import { ANIMALS_BY_ID } from '../data/animals';
import type { AnimalDef, FactionId } from '../data/animals';
import type { CardInstance, GameState, PlayerId } from './types';
import {
  MAX_CARDS_PER_LANE,
  getCardComputed,
  getEffectiveCost,
  getLocationScores,
  moveStagedCardToLocation,
  otherPlayer,
  stageCardToLocation,
} from './engine';

/**
 * Scores a draft card for the AI based on power-to-cost efficiency,
 * current round curve fit, faction synergy, and counter value.
 */
function scoreDraftCandidate(
  state: GameState,
  candidate: AnimalDef,
  aiPlayer: PlayerId
): number {
  const ownedCards: CardInstance[] = [
    ...state.hands[aiPlayer],
    ...state.locations.flatMap((l) => (aiPlayer === 'p1' ? l.p1Cards : l.p2Cards)),
  ];
  const factionCounts: Record<FactionId, number> = {
    sneaky: 0,
    horde: 0,
    acrobats: 0,
    titans: 0,
  };
  for (const c of ownedCards) {
    factionCounts[ANIMALS_BY_ID[c.defId].faction] += 1;
  }

  let score = candidate.basePower * 1.4 - candidate.baseCost * 0.65;

  // Curve fit: prefer cards playable this round or next
  if (candidate.baseCost <= state.round) score += 1.6;
  if (candidate.baseCost === state.round) score += 1.0;

  // Strong synergy cards
  if (factionCounts[candidate.faction] >= 1) score += 1.1;
  if (candidate.faction === 'horde' && factionCounts.horde >= 1) score += 1.5;
  if (candidate.id === 'buffaloes' && factionCounts.horde >= 1) score += 3.0;
  if (candidate.id === 'wild_boars' && factionCounts.horde >= 1) score += 2.2;
  if (candidate.id === 'hippopotamuses' && factionCounts.titans >= 1) score += 3.5;
  if (candidate.id === 'lions') score += 2.0;
  if (candidate.id === 'gorillas') score += 1.5;
  if (candidate.id === 'lynxes') score += 1.6;
  if (candidate.id === 'crocodile') score += 1.8;
  if (candidate.id === 'hyenas') score += 1.4;
  if (candidate.id === 'elephants') score += 1.5;
  if (candidate.id === 'fox' && state.round <= 2) score += 1.8;

  // Slight noise so games feel varied
  score += Math.random() * 0.6;
  return score;
}

export function chooseBotDraftPick(
  state: GameState,
  aiPlayer: PlayerId = 'p2'
): string | null {
  if (!state.draft) return null;
  const available = state.draft.cards.filter((c) => !state.draft!.pickedBy[c.id]);
  if (available.length === 0) return null;

  available.sort(
    (a, b) =>
      scoreDraftCandidate(state, b, aiPlayer) -
      scoreDraftCandidate(state, a, aiPlayer)
  );
  return available[0].id;
}

/**
 * Evaluates playing `card` at `locIndex` for the AI player.
 */
function scorePlacement(
  state: GameState,
  card: CardInstance,
  locIndex: number,
  aiPlayer: PlayerId
): number {
  const def = ANIMALS_BY_ID[card.defId];
  const loc = state.locations[locIndex];
  const enemy = otherPlayer(aiPlayer);
  const myCards = aiPlayer === 'p1' ? loc.p1Cards : loc.p2Cards;
  const enemyCards = enemy === 'p1' ? loc.p1Cards : loc.p2Cards;
  const revealedEnemy = enemyCards.filter((c) => c.revealed);
  const revealedAlly = myCards.filter((c) => c.revealed);

  const scores = getLocationScores(state, locIndex, 'all');
  const myLocTotal = aiPlayer === 'p1' ? scores.p1Total : scores.p2Total;
  const enemyLocTotal = aiPlayer === 'p1' ? scores.p2Total : scores.p1Total;
  const diff = myLocTotal - enemyLocTotal;

  let value = def.basePower + Math.max(0, card.powerMod) * 1.1;

  // Location bonuses
  if (loc.revealed) {
    if (loc.id === 'canopy_ridge' && def.baseCost <= 2) value += 2.6;
    if (loc.id === 'echo_canyon' && !loc.echoClaimed[aiPlayer]) value += 3.2;
    if (loc.id === 'tar_pit') {
      value += def.faction === 'titans' ? 1.5 : -2.2;
    }
    if (loc.id === 'silent_gorge' && def.abilityType === 'on_reveal') {
      value -= 2.4;
    }
  }

  // Faction passives
  if (def.faction === 'horde') {
    const hordeHere = myCards.filter(
      (c) => ANIMALS_BY_ID[c.defId].faction === 'horde'
    ).length;
    if (hordeHere === 1) value += 3.0; // Triggers +3 Horde!
  }
  if (def.faction === 'acrobats' && !(loc.revealed && loc.id === 'silent_gorge')) {
    value += revealedAlly.length * 1.1;
  }

  // Card-specific tactical evaluation
  if (def.id === 'crocodile' && revealedEnemy.length > 0) value += 4.2;
  if (def.id === 'hyenas' && myCards.length <= 2) value += 2.2;
  if (def.id === 'buffaloes') value += myLocTotal * 0.85;
  if (def.id === 'elephants') value += (myCards.length + revealedEnemy.length) * 0.9;
  if (def.id === 'lions' && revealedEnemy.some((e) => getEffectiveCost(state, e) <= 2)) {
    value += 4.0;
  }
  if (def.id === 'gorillas') {
    if (revealedAlly.length === 0) value += 3.8; // Free 6 power!
    else value -= 1.8;
  }
  if (def.id === 'monkeys') value -= revealedEnemy.length * 1.0;
  if (def.id === 'raccoons') {
    const enemyAcro = revealedEnemy.filter(
      (e) => ANIMALS_BY_ID[e.defId].faction === 'acrobats'
    ).length;
    value += (revealedEnemy.length - enemyAcro) - enemyAcro * 2.2;
  }
  if (def.id === 'octopus' && revealedEnemy.some((e) => getEffectiveCost(state, e) <= 2)) {
    value += 2.5;
  }
  if (def.id === 'snake' && revealedEnemy.length > 0) value += 1.4;
  if (def.id === 'tigers' && revealedEnemy.length > 0) value += 1.6;
  if (def.id === 'lynxes' && revealedEnemy.length === 0) value += 1.4;
  if (def.id === 'squirrels') {
    value += revealedAlly.filter((a) => getCardComputed(state, a, locIndex).isBuffed).length * 1.2;
  }
  if (def.id === 'wild_boars') {
    value += 2.5;
  }

  // Contest strategy: favor close/winnable lanes over already-lost blowouts
  if (diff < -10) value -= 2.0;
  else if (diff >= -4 && diff <= 4) value += 1.8;
  else if (diff > 8) value -= 0.8;

  // Prefer spreading slightly early
  if (state.round <= 2 && myCards.length === 0) value += 0.9;

  value += Math.random() * 0.45;
  return value;
}

/**
 * Computes and applies the AI's planning phase (optional Round 3 Sneaky moves + card plays).
 */
export function runBotPlanningTurn(
  initialState: GameState,
  aiPlayer: PlayerId = 'p2'
): GameState {
  let state = initialState;

  // Round 3: consider moving Sneaky cards (especially Fox / Leopard or escaping bad lane)
  if (state.round === 3) {
    const movable: Array<{ uid: string; fromLoc: number; defId: string }> = [];
    for (const loc of state.locations) {
      if (loc.revealed && loc.id === 'tar_pit') continue;
      const cards = aiPlayer === 'p1' ? loc.p1Cards : loc.p2Cards;
      for (const c of cards) {
        if (
          c.revealed &&
          ANIMALS_BY_ID[c.defId].faction === 'sneaky' &&
          !c.sneakyMoved
        ) {
          movable.push({ uid: c.uid, fromLoc: loc.index, defId: c.defId });
        }
      }
    }

    for (const m of movable) {
      let bestTarget = -1;
      let bestGain = m.defId === 'fox' || m.defId === 'leopard' ? -1 : 1.5;
      const fromScore = getLocationScores(state, m.fromLoc, aiPlayer);
      const fromLead = aiPlayer === 'p1' ? fromScore.p1Total - fromScore.p2Total : fromScore.p2Total - fromScore.p1Total;

      for (const loc of state.locations) {
        if (loc.index === m.fromLoc) continue;
        const laneCards = aiPlayer === 'p1' ? loc.p1Cards : loc.p2Cards;
        if (laneCards.length >= MAX_CARDS_PER_LANE) continue;
        const s = getLocationScores(state, loc.index, aiPlayer);
        const toLead = aiPlayer === 'p1' ? s.p1Total - s.p2Total : s.p2Total - s.p1Total;
        const gain =
          (m.defId === 'fox' ? 2.5 : 0) +
          (m.defId === 'leopard' ? 1.8 : 0) +
          (fromLead > 6 || fromLead < -8 ? 2.2 : 0) +
          (toLead >= -4 && toLead <= 2 ? 2.4 : 0) +
          Math.random() * 0.4;
        if (gain > bestGain) {
          bestGain = gain;
          bestTarget = loc.index;
        }
      }

      if (bestTarget !== -1) {
        state = moveStagedCardToLocation(state, aiPlayer, m.uid, bestTarget);
      }
    }
  }

  // Greedily play highest-value affordable (card, location) combinations
  for (let step = 0; step < 5; step++) {
    const energy = state.energyRemaining[aiPlayer];
    const hand = state.hands[aiPlayer];
    let bestPlay: { cardUid: string; locIndex: number; score: number } | null = null;

    for (const card of hand) {
      const cost = getEffectiveCost(state, card);
      if (cost > energy) continue;
      for (const loc of state.locations) {
        const myCards = aiPlayer === 'p1' ? loc.p1Cards : loc.p2Cards;
        if (myCards.length >= MAX_CARDS_PER_LANE) continue;
        const score = scorePlacement(state, card, loc.index, aiPlayer);
        if (!bestPlay || score > bestPlay.score) {
          bestPlay = { cardUid: card.uid, locIndex: loc.index, score };
        }
      }
    }

    if (!bestPlay) break;
    state = stageCardToLocation(state, aiPlayer, bestPlay.cardUid, bestPlay.locIndex);
  }

  return state;
}
