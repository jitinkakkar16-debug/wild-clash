import { ANIMALS, ANIMALS_BY_ID } from '../data/animals';
import type { AnimalDef } from '../data/animals';
import { LOCATIONS, LOCATIONS_BY_ID } from '../data/locations';
import type { LocationId } from '../data/locations';
import type {
  BoardLocation,
  CardInstance,
  CardPowerBreakdown,
  ComputedCardPower,
  GameEvent,
  GameMode,
  GameState,
  LocationScores,
  MatchSummary,
  PlayerId,
} from './types';

export const MAX_CARDS_PER_LANE = 4;

export function otherPlayer(p: PlayerId): PlayerId {
  return p === 'p1' ? 'p2' : 'p1';
}

export function getRoundEnergy(round: 1 | 2 | 3 | 4): number {
  return round;
}

export function getDraftPickOrder(round: 1 | 2 | 3 | 4): [PlayerId, PlayerId] {
  // R1: P1 first -> P2 priority
  // R2: P2 first -> P1 priority
  // R3: P1 first -> P2 priority
  // R4: P2 first -> P1 priority
  return round % 2 === 1 ? ['p1', 'p2'] : ['p2', 'p1'];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    draftDeck: [...state.draftDeck],
    discardPile: [...state.discardPile],
    reserveLocations: [...state.reserveLocations],
    locations: state.locations.map((loc) => ({
      ...loc,
      p1Cards: loc.p1Cards.map((c) => ({
        ...c,
        powerHistory: c.powerHistory ? c.powerHistory.map((h) => ({ ...h })) : undefined,
      })),
      p2Cards: loc.p2Cards.map((c) => ({
        ...c,
        powerHistory: c.powerHistory ? c.powerHistory.map((h) => ({ ...h })) : undefined,
      })),
      echoClaimed: { ...loc.echoClaimed },
    })) as [BoardLocation, BoardLocation, BoardLocation],
    hands: {
      p1: state.hands.p1.map((c) => ({
        ...c,
        powerHistory: c.powerHistory ? c.powerHistory.map((h) => ({ ...h })) : undefined,
      })),
      p2: state.hands.p2.map((c) => ({
        ...c,
        powerHistory: c.powerHistory ? c.powerHistory.map((h) => ({ ...h })) : undefined,
      })),
    },
    energyRemaining: { ...state.energyRemaining },
    turnHistory: state.turnHistory.map((a) => ({ ...a })),
    draft: state.draft
      ? {
          ...state.draft,
          cards: [...state.draft.cards],
          pickOrder: [...state.draft.pickOrder] as [PlayerId, PlayerId],
          pickedBy: { ...state.draft.pickedBy },
        }
      : null,
    planningReady: { ...state.planningReady },
    summary: state.summary ? { ...state.summary } : null,
  };
}

function makeCard(
  state: GameState,
  defId: string,
  owner: PlayerId,
  costMod = 0
): CardInstance {
  state.uidSeq += 1;
  return {
    uid: `c_${state.uidSeq}_${defId}`,
    defId,
    owner,
    powerMod: 0,
    powerHistory: [],
    costMod,
    revealed: false,
    stagedThisRound: false,
    movedFromLocation: null,
    sneakyMoved: false,
  };
}

function getLaneCards(loc: BoardLocation, player: PlayerId): CardInstance[] {
  return player === 'p1' ? loc.p1Cards : loc.p2Cards;
}

function hasRevealedCard(
  loc: BoardLocation,
  owner: PlayerId,
  defId: string
): boolean {
  return getLaneCards(loc, owner).some((c) => c.revealed && c.defId === defId);
}

export function getEffectiveCost(
  state: GameState,
  card: CardInstance
): number {
  const def = ANIMALS_BY_ID[card.defId];
  let cost = def.baseCost + card.costMod;
  if (def.id === 'hippopotamuses') {
    let otherTitans = 0;
    for (const loc of state.locations) {
      for (const c of [...loc.p1Cards, ...loc.p2Cards]) {
        if (c.uid !== card.uid && c.revealed && ANIMALS_BY_ID[c.defId].faction === 'titans') {
          otherTitans += 1;
        }
      }
    }
    if (otherTitans >= 2) {
      cost -= 2;
    }
  }
  return Math.max(1, cost);
}

function computeNonSquirrelPower(
  _state: GameState,
  card: CardInstance,
  loc: BoardLocation | null
): number {
  const def = ANIMALS_BY_ID[card.defId];
  let power = def.basePower;

  // Titans ignore negative powerMod
  const mod =
    def.faction === 'titans' ? Math.max(0, card.powerMod) : card.powerMod;
  power += mod;

  if (loc && card.revealed) {
    const enemy = otherPlayer(card.owner);
    const enemyHasTigers =
      loc.revealed && hasRevealedCard(loc, enemy, 'tigers');

    // Elephants: +1 for each other revealed card here (both sides)
    if (def.id === 'elephants' && !enemyHasTigers) {
      const others = [...loc.p1Cards, ...loc.p2Cards].filter(
        (c) => c.uid !== card.uid && c.revealed
      ).length;
      power += others;
    }

    // Location Ongoing modifiers
    if (loc.revealed) {
      if (loc.id === 'tar_pit' && def.faction !== 'titans') {
        power -= 1;
      }
      if (loc.id === 'canopy_ridge' && def.baseCost <= 2 && !enemyHasTigers) {
        power += 2;
      }
    }
  }

  return Math.max(0, power);
}

export function getCardComputed(
  state: GameState,
  card: CardInstance,
  locIndex: number | null
): ComputedCardPower {
  const def = ANIMALS_BY_ID[card.defId];
  const loc = locIndex !== null ? state.locations[locIndex] : null;
  let power = computeNonSquirrelPower(state, card, loc);

  if (loc && card.revealed && def.id === 'squirrels') {
    const enemy = otherPlayer(card.owner);
    const enemyHasTigers =
      loc.revealed && hasRevealedCard(loc, enemy, 'tigers');
    if (!enemyHasTigers) {
      const allies = getLaneCards(loc, card.owner);
      const buffedAllies = allies.filter((other) => {
        if (other.uid === card.uid || !other.revealed) return false;
        const otherDef = ANIMALS_BY_ID[other.defId];
        return computeNonSquirrelPower(state, other, loc) > otherDef.basePower;
      }).length;
      power += buffedAllies;
    }
  }

  const isLocked =
    Boolean(loc && loc.revealed && loc.id === 'tar_pit') && card.revealed;
  const canSneakyMove =
    state.phase === 'planning' &&
    state.round === 3 &&
    card.owner === state.activePlayer &&
    card.revealed &&
    def.faction === 'sneaky' &&
    !card.sneakyMoved &&
    !isLocked &&
    state.locations.some(
      (l) =>
        l.index !== locIndex &&
        getLaneCards(l, card.owner).length < MAX_CARDS_PER_LANE
    );

  return {
    basePower: def.basePower,
    effectivePower: Math.max(0, power),
    effectiveCost: getEffectiveCost(state, card),
    isBuffed: power > def.basePower,
    isDebuffed: power < def.basePower || (def.faction !== 'titans' && card.powerMod < 0 && power <= def.basePower),
    isLocked,
    canSneakyMove,
    faction: def.faction,
  };
}

export function getCardPowerBreakdown(
  state: GameState,
  card: CardInstance,
  locIndex: number | null
): CardPowerBreakdown {
  const def = ANIMALS_BY_ID[card.defId];
  const loc = locIndex !== null ? state.locations[locIndex] : null;
  const computed = getCardComputed(state, card, locIndex);
  const items: Array<{ label: string; delta: number }> = [
    { label: 'Base Power', delta: def.basePower },
  ];
  const costNotes: string[] = [`Base Cost: ${def.baseCost}`];
  const statuses: string[] = [];

  if (def.faction === 'titans') {
    statuses.push('Immune to Power reduction');
  }
  if (card.isCopy) {
    statuses.push('Exact Copy');
  }
  if (card.sneakyMoved) {
    statuses.push('Moved (Sneaky R3)');
  }

  // Recorded persistent modifications (powerHistory)
  const history = card.powerHistory ?? [];
  if (history.length > 0) {
    for (const h of history) {
      if (def.faction === 'titans' && h.delta < 0) continue;
      items.push({ label: h.source, delta: h.delta });
    }
  } else if (card.powerMod !== 0) {
    const shownMod = def.faction === 'titans' ? Math.max(0, card.powerMod) : card.powerMod;
    if (shownMod !== 0) {
      items.push({ label: shownMod > 0 ? 'Permanent Buffs' : 'Permanent Debuffs', delta: shownMod });
    }
  }

  if (loc && card.revealed) {
    const enemy = otherPlayer(card.owner);
    const enemyHasTigers = loc.revealed && hasRevealedCard(loc, enemy, 'tigers');
    const enemyHasLynxes = loc.revealed && hasRevealedCard(loc, enemy, 'lynxes');
    const silentGorge = loc.revealed && loc.id === 'silent_gorge';

    if (enemyHasTigers) {
      statuses.push('Buffs blocked (Enemy Tigers)');
    }
    if (silentGorge) {
      statuses.push('On Reveal suppressed (Silent Gorge)');
    } else if (enemyHasLynxes) {
      statuses.push('On Reveal suppressed (Enemy Lynxes)');
    }

    // Ongoing: Elephants
    if (def.id === 'elephants' && !enemyHasTigers) {
      const others = [...loc.p1Cards, ...loc.p2Cards].filter(
        (c) => c.uid !== card.uid && c.revealed
      ).length;
      if (others > 0) items.push({ label: `Elephants (${others} other cards)`, delta: others });
    }

    // Ongoing: Squirrels
    if (def.id === 'squirrels' && !enemyHasTigers) {
      const allies = getLaneCards(loc, card.owner);
      const buffedAllies = allies.filter((other) => {
        if (other.uid === card.uid || !other.revealed) return false;
        const otherDef = ANIMALS_BY_ID[other.defId];
        return computeNonSquirrelPower(state, other, loc) > otherDef.basePower;
      }).length;
      if (buffedAllies > 0) {
        items.push({ label: `Squirrels (${buffedAllies} buffed allies)`, delta: buffedAllies });
      }
    }

    // Location modifiers
    if (loc.revealed && loc.id === 'tar_pit') {
      statuses.push('Cannot move (Tar Pit)');
      if (def.faction !== 'titans') {
        items.push({ label: 'Tar Pit', delta: -1 });
      } else {
        statuses.push('Tar Pit -1 ignored (Titan)');
      }
    }
    if (loc.revealed && loc.id === 'canopy_ridge' && def.baseCost <= 2) {
      if (!enemyHasTigers) {
        items.push({ label: 'Canopy Ridge', delta: 2 });
      } else {
        statuses.push('Canopy Ridge +2 blocked (Tigers)');
      }
    }
    if (def.id === 'buffaloes') {
      statuses.push('Doubles your total lane Power');
    }
  }

  // Cost notes
  if (card.costMod !== 0) {
    costNotes.push(`Scavenger Pit: ${card.costMod}`);
  }
  if (def.id === 'hippopotamuses') {
    let otherTitans = 0;
    for (const l of state.locations) {
      for (const c of [...l.p1Cards, ...l.p2Cards]) {
        if (c.uid !== card.uid && c.revealed && ANIMALS_BY_ID[c.defId].faction === 'titans') {
          otherTitans += 1;
        }
      }
    }
    if (otherTitans >= 2) {
      costNotes.push(`Titan Synergy (${otherTitans} Titans): -2`);
    }
  }

  return {
    basePower: def.basePower,
    effectivePower: computed.effectivePower,
    baseCost: def.baseCost,
    effectiveCost: computed.effectiveCost,
    items,
    costNotes,
    statuses,
  };
}

export function getLocationScores(
  state: GameState,
  locIndex: number,
  viewer?: PlayerId | 'all'
): LocationScores {
  const loc = state.locations[locIndex];

  const calcSide = (side: PlayerId) => {
    const cards = getLaneCards(loc, side).filter(
      (c) => c.revealed || viewer === 'all' || viewer === side
    );
    let baseTotal = 0;
    let hordeCount = 0;
    let buffaloesCount = 0;

    for (const c of cards) {
      const comp = getCardComputed(state, c, locIndex);
      baseTotal += comp.effectivePower;
      if (comp.faction === 'horde') hordeCount += 1;
      if (c.defId === 'buffaloes') buffaloesCount += 1;
    }

    const hordeBonus = hordeCount >= 2;
    let total = baseTotal + (hordeBonus ? 3 : 0);
    if (buffaloesCount > 0) {
      total *= Math.pow(2, buffaloesCount);
    }

    return { baseTotal, hordeBonus, buffaloesCount, total };
  };

  const p1 = calcSide('p1');
  const p2 = calcSide('p2');
  const winner: PlayerId | 'draw' =
    p1.total > p2.total ? 'p1' : p2.total > p1.total ? 'p2' : 'draw';

  return {
    p1BaseTotal: p1.baseTotal,
    p2BaseTotal: p2.baseTotal,
    p1HordeBonus: p1.hordeBonus,
    p2HordeBonus: p2.hordeBonus,
    p1BuffaloesCount: p1.buffaloesCount,
    p2BuffaloesCount: p2.buffaloesCount,
    p1Total: p1.total,
    p2Total: p2.total,
    winner,
  };
}

export function createInitialMenuState(): GameState {
  const dummyLocs: [BoardLocation, BoardLocation, BoardLocation] = [
    {
      index: 0,
      id: 'canopy_ridge',
      revealed: true,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
    {
      index: 1,
      id: 'echo_canyon',
      revealed: false,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
    {
      index: 2,
      id: 'highland_ledge',
      revealed: false,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
  ];
  return {
    mode: 'ai',
    phase: 'menu',
    round: 1,
    activePlayer: 'p1',
    curtainTarget: 'draft',
    curtainLabel: '',
    revealPriority: 'p2',
    draftDeck: [],
    discardPile: [],
    reserveLocations: [],
    locations: dummyLocs,
    hands: { p1: [], p2: [] },
    energyRemaining: { p1: 1, p2: 1 },
    turnHistory: [],
    draft: null,
    planningReady: { p1: false, p2: false },
    statusBanner: null,
    summary: null,
    eventSeq: 0,
    uidSeq: 0,
  };
}

export function startNewMatch(mode: GameMode): GameState {
  const shuffledAnimalIds = shuffle(ANIMALS.map((a) => a.id));
  const shuffledLocIds = shuffle(LOCATIONS.map((l) => l.id));

  const state = createInitialMenuState();
  state.mode = mode;
  state.round = 1;
  state.locations = [
    {
      index: 0,
      id: shuffledLocIds[0],
      revealed: true,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
    {
      index: 1,
      id: shuffledLocIds[1],
      revealed: false,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
    {
      index: 2,
      id: shuffledLocIds[2],
      revealed: false,
      p1Cards: [],
      p2Cards: [],
      echoClaimed: { p1: false, p2: false },
    },
  ];
  state.reserveLocations = shuffledLocIds.slice(3);

  const p1Start = shuffledAnimalIds.slice(0, 3);
  const p2Start = shuffledAnimalIds.slice(3, 6);
  state.draftDeck = shuffledAnimalIds.slice(6); // 14 cards

  state.hands.p1 = p1Start.map((id) => makeCard(state, id, 'p1'));
  state.hands.p2 = p2Start.map((id) => makeCard(state, id, 'p2'));

  openRoundDraft(state, 1);
  // Hold on pre-draft starting hand view so player can plan synergies before Draft 1
  state.phase = 'starting_hand';
  return state;
}

export function beginFirstDraft(prevState: GameState): GameState {
  const state = cloneState(prevState);
  state.phase = 'draft';
  return state;
}

export function openRoundDraft(state: GameState, round: 1 | 2 | 3 | 4): void {
  state.round = round;
  const pickOrder = getDraftPickOrder(round);
  state.revealPriority = pickOrder[1];
  state.energyRemaining = { p1: getRoundEnergy(round), p2: getRoundEnergy(round) };
  state.planningReady = { p1: false, p2: false };
  state.turnHistory = [];

  const offerIds = state.draftDeck.splice(0, 3);
  const offerCards: AnimalDef[] = offerIds.map((id) => ANIMALS_BY_ID[id]);

  state.draft = {
    cards: offerCards,
    pickOrder,
    pickIndex: 0,
    pickedBy: {},
    discardedId: null,
  };
  state.activePlayer = pickOrder[0];

  if (state.mode === 'pvp' && round > 1) {
    state.phase = 'curtain';
    state.curtainTarget = 'draft';
    state.curtainLabel = `${pickOrder[0] === 'p1' ? 'Player 1' : 'Player 2'} — Round ${round} Draft`;
  } else {
    state.phase = 'draft';
  }
}

export function pickDraftCard(
  prevState: GameState,
  animalId: string
): { state: GameState; events: GameEvent[]; draftComplete: boolean } {
  const state = cloneState(prevState);
  const events: GameEvent[] = [];
  const draft = state.draft;
  if (!draft || draft.pickIndex >= 2) {
    return { state, events, draftComplete: true };
  }
  if (draft.pickedBy[animalId]) {
    return { state, events, draftComplete: false };
  }

  const picker = draft.pickOrder[draft.pickIndex];
  draft.pickedBy[animalId] = picker;
  const newCard = makeCard(state, animalId, picker);
  state.hands[picker].push(newCard);

  state.eventSeq += 1;
  events.push({
    id: state.eventSeq,
    kind: 'draft_pick',
    player: picker,
    cardUid: newCard.uid,
    text: `${ANIMALS_BY_ID[animalId].name} drafted`,
  });

  draft.pickIndex += 1;

  if (draft.pickIndex === 1) {
    state.activePlayer = draft.pickOrder[1];
    return { state, events, draftComplete: false };
  }

  // Second pick complete: discard the 3rd unpicked card
  const remaining = draft.cards.find((c) => !draft.pickedBy[c.id]);
  if (remaining) {
    draft.discardedId = remaining.id;
    state.discardPile.push(remaining.id);
    state.eventSeq += 1;
    events.push({
      id: state.eventSeq,
      kind: 'discard',
      text: `${remaining.name} discarded`,
    });
  }

  return { state, events, draftComplete: true };
}

export function finishDraftToPlanning(prevState: GameState): GameState {
  const state = cloneState(prevState);
  state.draft = null;
  state.activePlayer = 'p1';
  state.planningReady = { p1: false, p2: false };
  state.turnHistory = [];
  if (state.mode === 'pvp') {
    state.phase = 'curtain';
    state.curtainTarget = 'planning';
    state.curtainLabel = `Player 1 — Round ${state.round} Planning`;
  } else {
    state.phase = 'planning';
  }
  return state;
}

export function clearTurnHistory(prevState: GameState): GameState {
  if (prevState.turnHistory.length === 0) return prevState;
  const state = cloneState(prevState);
  state.turnHistory = [];
  return state;
}

export function stageCardToLocation(
  prevState: GameState,
  player: PlayerId,
  cardUid: string,
  locIndex: number
): GameState {
  const state = cloneState(prevState);
  const handIdx = state.hands[player].findIndex((c) => c.uid === cardUid);
  if (handIdx === -1) return prevState;

  const loc = state.locations[locIndex];
  if (!loc) return prevState;
  const laneCards = getLaneCards(loc, player);
  if (laneCards.length >= MAX_CARDS_PER_LANE) return prevState;

  const card = state.hands[player][handIdx];
  const cost = getEffectiveCost(state, card);
  if (cost > state.energyRemaining[player]) return prevState;

  state.hands[player].splice(handIdx, 1);
  state.energyRemaining[player] -= cost;
  card.stagedThisRound = true;
  card.revealed = false;
  card.playedRound = state.round;
  laneCards.push(card);

  // Record uncommitted action for Undo / Undo All
  if (player === state.activePlayer) {
    state.turnHistory.push({
      type: 'PLAY',
      cardId: card.uid,
      locIdx: locIndex,
      costPaid: cost,
    });
  }

  return state;
}

export function unstageCardToHand(
  prevState: GameState,
  player: PlayerId,
  cardUid: string
): GameState {
  const state = cloneState(prevState);
  for (const loc of state.locations) {
    const laneCards = getLaneCards(loc, player);
    const idx = laneCards.findIndex((c) => c.uid === cardUid && c.stagedThisRound);
    if (idx !== -1) {
      const [card] = laneCards.splice(idx, 1);
      card.stagedThisRound = false;
      card.revealed = false;
      card.playedRound = undefined;

      // Refund exact costPaid from turnHistory if recorded (otherwise fallback to getEffectiveCost)
      let refund = getEffectiveCost(state, card);
      if (player === state.activePlayer) {
        const histIdx = [...state.turnHistory]
          .reverse()
          .findIndex((a) => a.type === 'PLAY' && a.cardId === card.uid);
        if (histIdx !== -1) {
          const actualIdx = state.turnHistory.length - 1 - histIdx;
          const entry = state.turnHistory[actualIdx];
          if (entry.type === 'PLAY') refund = entry.costPaid;
          state.turnHistory.splice(actualIdx, 1);
        }
      }

      state.energyRemaining[player] += refund;
      state.hands[player].push(card);
      return state;
    }
  }
  return prevState;
}

export function moveStagedCardToLocation(
  prevState: GameState,
  player: PlayerId,
  cardUid: string,
  targetLocIndex: number
): GameState {
  const state = cloneState(prevState);
  const targetLoc = state.locations[targetLocIndex];
  if (!targetLoc) return prevState;

  let sourceLocIndex = -1;
  let cardIdx = -1;
  for (const loc of state.locations) {
    const idx = getLaneCards(loc, player).findIndex((c) => c.uid === cardUid);
    if (idx !== -1) {
      sourceLocIndex = loc.index;
      cardIdx = idx;
      break;
    }
  }
  if (sourceLocIndex === -1 || sourceLocIndex === targetLocIndex) {
    return prevState;
  }

  const sourceCards = getLaneCards(state.locations[sourceLocIndex], player);
  const card = sourceCards[cardIdx];

  // Moving a newly staged card freely reassigns it (no Energy double-charge)
  if (card.stagedThisRound) {
    if (getLaneCards(targetLoc, player).length >= MAX_CARDS_PER_LANE) {
      return prevState;
    }
    sourceCards.splice(cardIdx, 1);
    getLaneCards(targetLoc, player).push(card);

    if (player === state.activePlayer) {
      const entry = state.turnHistory.find(
        (a) => a.type === 'PLAY' && a.cardId === card.uid
      );
      if (entry && entry.type === 'PLAY') {
        entry.locIdx = targetLocIndex;
      }
    }
    return state;
  }

  // Round 3 Sneaky move!
  if (state.round === 3 && card.revealed) {
    const def = ANIMALS_BY_ID[card.defId];
    if (def.faction !== 'sneaky') return prevState;

    // Allow returning a sneaky card back to its original location before committing
    if (card.sneakyMoved && card.movedFromLocation === targetLocIndex) {
      if (getLaneCards(targetLoc, player).length >= MAX_CARDS_PER_LANE) {
        return prevState;
      }
      sourceCards.splice(cardIdx, 1);
      card.sneakyMoved = false;
      card.movedFromLocation = null;
      getLaneCards(targetLoc, player).push(card);

      if (player === state.activePlayer) {
        state.turnHistory = state.turnHistory.filter(
          (a) => !(a.type === 'MOVE' && a.cardId === card.uid)
        );
      }
      return state;
    }

    // Allow retargeting an already-moved Sneaky card to another open lane before End Turn
    if (card.sneakyMoved && card.movedFromLocation !== null && card.movedFromLocation !== undefined) {
      if (getLaneCards(targetLoc, player).length >= MAX_CARDS_PER_LANE) {
        return prevState;
      }
      sourceCards.splice(cardIdx, 1);
      getLaneCards(targetLoc, player).push(card);
      if (player === state.activePlayer) {
        const entry = state.turnHistory.find(
          (a) => a.type === 'MOVE' && a.cardId === card.uid
        );
        if (entry && entry.type === 'MOVE') {
          entry.toLocIdx = targetLocIndex;
        }
      }
      return state;
    }

    // Cannot move if locked in Tar Pit
    if (card.sneakyMoved) return prevState;
    const srcLoc = state.locations[sourceLocIndex];
    if (srcLoc.revealed && srcLoc.id === 'tar_pit') return prevState;
    if (getLaneCards(targetLoc, player).length >= MAX_CARDS_PER_LANE) {
      return prevState;
    }

    sourceCards.splice(cardIdx, 1);
    card.sneakyMoved = true;
    card.movedFromLocation = sourceLocIndex;
    getLaneCards(targetLoc, player).push(card);

    if (player === state.activePlayer) {
      state.turnHistory.push({
        type: 'MOVE',
        cardId: card.uid,
        fromLocIdx: sourceLocIndex,
        toLocIdx: targetLocIndex,
      });
    }
    return state;
  }

  return prevState;
}

export function undoSneakyMove(
  prevState: GameState,
  player: PlayerId,
  cardUid: string
): GameState {
  for (const loc of prevState.locations) {
    const card = getLaneCards(loc, player).find(
      (c) => c.uid === cardUid && c.sneakyMoved && c.movedFromLocation !== null && c.movedFromLocation !== undefined
    );
    if (card && card.movedFromLocation !== null && card.movedFromLocation !== undefined) {
      return moveStagedCardToLocation(prevState, player, cardUid, card.movedFromLocation);
    }
  }
  return prevState;
}

/**
 * Pops and reverts the most recent uncommitted action in turnHistory for the active player.
 */
export function undoLastTurnAction(prevState: GameState): GameState {
  if (prevState.phase !== 'planning' || prevState.turnHistory.length === 0) {
    return prevState;
  }
  const state = cloneState(prevState);
  const player = state.activePlayer;
  const action = state.turnHistory.pop();
  if (!action) return prevState;

  if (action.type === 'PLAY') {
    const laneCards = getLaneCards(state.locations[action.locIdx], player);
    let idx = laneCards.findIndex((c) => c.uid === action.cardId && c.stagedThisRound);
    let sourceLane = laneCards;
    if (idx === -1) {
      // Defensive fallback if card shifted locations
      for (const loc of state.locations) {
        const arr = getLaneCards(loc, player);
        const f = arr.findIndex((c) => c.uid === action.cardId && c.stagedThisRound);
        if (f !== -1) {
          idx = f;
          sourceLane = arr;
          break;
        }
      }
    }
    if (idx !== -1) {
      const [card] = sourceLane.splice(idx, 1);
      card.stagedThisRound = false;
      card.revealed = false;
      card.playedRound = undefined;
      state.energyRemaining[player] += action.costPaid;
      state.hands[player].push(card);
    }
    return state;
  }

  // action.type === 'MOVE'
  for (const loc of state.locations) {
    const arr = getLaneCards(loc, player);
    const idx = arr.findIndex((c) => c.uid === action.cardId && c.sneakyMoved);
    if (idx !== -1) {
      const originArr = getLaneCards(state.locations[action.fromLocIdx], player);
      if (originArr.length < MAX_CARDS_PER_LANE) {
        const [card] = arr.splice(idx, 1);
        card.sneakyMoved = false;
        card.movedFromLocation = null;
        originArr.push(card);
      }
      break;
    }
  }
  return state;
}

/**
 * Reverts all uncommitted actions in turnHistory for the active player's current planning turn.
 */
export function undoAllTurnActions(prevState: GameState): GameState {
  let state = prevState;
  let guard = 0;
  while (state.phase === 'planning' && state.turnHistory.length > 0 && guard < 20) {
    const next = undoLastTurnAction(state);
    if (next === state) break;
    state = next;
    guard += 1;
  }
  return state;
}

/**
 * Helper to apply power delta respecting Titans & Tigers rules
 */
function applyPowerDelta(
  state: GameState,
  card: CardInstance,
  delta: number,
  locIndex: number,
  events: GameEvent[],
  reason?: string
): boolean {
  if (delta === 0) return false;
  const def = ANIMALS_BY_ID[card.defId];
  const loc = state.locations[locIndex];

  if (delta < 0 && def.faction === 'titans') {
    state.eventSeq += 1;
    events.push({
      id: state.eventSeq,
      kind: 'blocked',
      cardUid: card.uid,
      locationIndex: locIndex,
      text: `${def.name} resists -`,
    });
    return false;
  }

  if (
    delta > 0 &&
    loc &&
    loc.revealed &&
    hasRevealedCard(loc, otherPlayer(card.owner), 'tigers')
  ) {
    state.eventSeq += 1;
    events.push({
      id: state.eventSeq,
      kind: 'blocked',
      cardUid: card.uid,
      locationIndex: locIndex,
      text: `Tigers blocks +`,
    });
    return false;
  }

  card.powerMod += delta;
  if (!card.powerHistory) card.powerHistory = [];
  const label = (reason ?? (delta > 0 ? 'Buff' : 'Debuff')).replace(/\s*[+-]\d+.*$/, '').trim() || (delta > 0 ? 'Buff' : 'Debuff');
  card.powerHistory.push({ source: label, delta });
  card.flashKey = (card.flashKey ?? 0) + 1;
  state.eventSeq += 1;
  events.push({
    id: state.eventSeq,
    kind: delta > 0 ? 'buff' : 'debuff',
    cardUid: card.uid,
    locationIndex: locIndex,
    player: card.owner,
    amount: delta,
    text: reason ?? (delta > 0 ? `+${delta}` : `${delta}`),
  });
  return true;
}

function findCardLocation(
  state: GameState,
  cardUid: string
): { locIndex: number; side: PlayerId; card: CardInstance } | null {
  for (const loc of state.locations) {
    for (const side of ['p1', 'p2'] as PlayerId[]) {
      const card = getLaneCards(loc, side).find((c) => c.uid === cardUid);
      if (card) return { locIndex: loc.index, side, card };
    }
  }
  return null;
}

function openLocationsFor(
  state: GameState,
  side: PlayerId,
  excludeLocIndex: number
): BoardLocation[] {
  return state.locations.filter(
    (l) => l.index !== excludeLocIndex && getLaneCards(l, side).length < MAX_CARDS_PER_LANE
  );
}

/**
 * Triggers movement side-effects: Fox (+2), Leopard (carry 1 other ally +1),
 * and enemy Rhinoceroses at origin following.
 */
function performMoveWithTriggers(
  state: GameState,
  card: CardInstance,
  fromLocIndex: number,
  toLocIndex: number,
  events: GameEvent[],
  alreadyInTarget: boolean,
  depth = 0
): void {
  if (depth > 4) return;
  const fromLoc = state.locations[fromLocIndex];
  const toLoc = state.locations[toLocIndex];
  const side = card.owner;

  if (!alreadyInTarget) {
    if (fromLoc.revealed && fromLoc.id === 'tar_pit') return;
    if (getLaneCards(toLoc, side).length >= MAX_CARDS_PER_LANE) return;
    const srcArr = getLaneCards(fromLoc, side);
    const idx = srcArr.findIndex((c) => c.uid === card.uid);
    if (idx === -1) return;
    srcArr.splice(idx, 1);
    getLaneCards(toLoc, side).push(card);
  }

  card.movedFromLocation = null;
  state.eventSeq += 1;
  events.push({
    id: state.eventSeq,
    kind: 'move',
    cardUid: card.uid,
    locationIndex: toLocIndex,
    player: side,
    text: `${ANIMALS_BY_ID[card.defId].name} moved`,
  });

  // Fox: +2 Power each time it moves
  if (card.defId === 'fox') {
    applyPowerDelta(state, card, 2, toLocIndex, events, 'Fox +2');
  }

  // Enemy Rhinoceroses at origin: follow the moving card to destination if space allows!
  const enemy = otherPlayer(side);
  const enemyRhinos = getLaneCards(fromLoc, enemy).filter(
    (c) => c.revealed && c.defId === 'rhinoceroses'
  );
  for (const rhino of enemyRhinos) {
    if (
      !(fromLoc.revealed && fromLoc.id === 'tar_pit') &&
      getLaneCards(toLoc, enemy).length < MAX_CARDS_PER_LANE
    ) {
      performMoveWithTriggers(state, rhino, fromLocIndex, toLocIndex, events, false, depth + 1);
    }
  }

  // Leopard: Move 1 random other ally from origin to a random open location and give it +1 Power
  if (card.defId === 'leopard') {
    const eligibleAllies = getLaneCards(fromLoc, side).filter(
      (c) => c.uid !== card.uid && c.revealed && !(fromLoc.revealed && fromLoc.id === 'tar_pit')
    );
    if (eligibleAllies.length > 0) {
      const ally = eligibleAllies[Math.floor(Math.random() * eligibleAllies.length)];
      const opens = openLocationsFor(state, side, fromLocIndex);
      if (opens.length > 0) {
        const dest = opens[Math.floor(Math.random() * opens.length)];
        performMoveWithTriggers(state, ally, fromLocIndex, dest.index, events, false, depth + 1);
        applyPowerDelta(state, ally, 1, dest.index, events, 'Leopard +1');
      }
    }
  }
}

export interface ResolutionFrame {
  state: GameState;
  events: GameEvent[];
  banner: string;
  shake?: boolean;
  delayMs: number;
  spotlightCardUid?: string | null;
}

/**
 * Computes the complete ordered sequence of visual resolution frames for a round
 * so the UI can play crisp 3D flips, popups, shakes, moves, and swaps one beat at a time.
 */
export function buildRoundResolutionFrames(prevState: GameState): ResolutionFrame[] {
  const state = cloneState(prevState);
  state.phase = 'resolving';
  state.turnHistory = [];
  const frames: ResolutionFrame[] = [];
  const priority = state.revealPriority;
  const second = otherPlayer(priority);

  const pushFrame = (
    banner: string,
    events: GameEvent[],
    delayMs = 750,
    shake = false,
    spotlightCardUid: string | null = null
  ) => {
    state.statusBanner = banner;
    frames.push({ state: cloneState(state), events, banner, shake, delayMs, spotlightCardUid });
  };

  // 1) Process Round 3 Sneaky moves (already positioned during planning)
  if (state.round === 3) {
    const movedList: Array<{ card: CardInstance; from: number; to: number }> = [];
    for (const p of [priority, second]) {
      for (const loc of state.locations) {
        for (const c of getLaneCards(loc, p)) {
          if (c.sneakyMoved && c.movedFromLocation !== null && c.movedFromLocation !== undefined) {
            movedList.push({ card: c, from: c.movedFromLocation, to: loc.index });
          }
        }
      }
    }
    for (const m of movedList) {
      const evs: GameEvent[] = [];
      performMoveWithTriggers(state, m.card, m.from, m.to, evs, true);
      pushFrame(
        `${ANIMALS_BY_ID[m.card.defId].name} sneaks to ${LOCATIONS_BY_ID[state.locations[m.to].id].name}`,
        evs,
        1050,
        false,
        m.card.uid
      );
    }
  }

  // 2) Reveal staged cards left-to-right across Locations 0 -> 1 -> 2
  for (let locIdx = 0; locIdx < 3; locIdx++) {
    const loc = state.locations[locIdx];
    const order: PlayerId[] = [priority, second];

    for (const side of order) {
      const stagedIds = getLaneCards(loc, side)
        .filter((c) => c.stagedThisRound && !c.revealed)
        .map((c) => c.uid);

      for (const uid of stagedIds) {
        // Card might have been swapped/destroyed? Verify it's still here
        const found = findCardLocation(state, uid);
        if (!found || found.locIndex !== locIdx) continue;
        const card = found.card;
        const def = ANIMALS_BY_ID[card.defId];
        const currentLoc = state.locations[locIdx];
        const sideLabel =
          state.mode === 'ai' ? (side === 'p1' ? 'You' : 'AI') : side === 'p1' ? 'P1' : 'P2';

        // Beat A: Flip card alone (550ms flip animation + 450ms spotlight pause = 1000ms)
        const flipEvs: GameEvent[] = [];
        card.revealed = true;
        card.stagedThisRound = false;
        card.flashKey = (card.flashKey ?? 0) + 1;
        state.eventSeq += 1;
        flipEvs.push({
          id: state.eventSeq,
          kind: 'flip',
          cardUid: card.uid,
          locationIndex: locIdx,
          player: side,
          text: `${def.name} reveals`,
        });
        pushFrame(
          `${sideLabel} reveals ${def.name} at ${LOCATIONS_BY_ID[currentLoc.id].name}`,
          flipEvs,
          1000,
          false,
          card.uid
        );

        // Beat B: Ability / Echo Canyon / Acrobats / VFX / popups (750ms)
        const evs: GameEvent[] = [];
        let shake = false;

        // Echo Canyon: first card each player reveals here gets +3 Power
        if (currentLoc.revealed && currentLoc.id === 'echo_canyon' && !currentLoc.echoClaimed[side]) {
          currentLoc.echoClaimed[side] = true;
          applyPowerDelta(state, card, 3, locIdx, evs, 'Echo +3');
        }

        const silentGorge = currentLoc.revealed && currentLoc.id === 'silent_gorge';
        const enemyLynxes = hasRevealedCard(currentLoc, otherPlayer(side), 'lynxes');
        const onRevealBlocked = silentGorge || enemyLynxes;

        // Faction Passive: The Acrobats (On Reveal: +1 to all other allies here)
        if (def.faction === 'acrobats') {
          if (onRevealBlocked) {
            state.eventSeq += 1;
            evs.push({
              id: state.eventSeq,
              kind: 'blocked',
              cardUid: card.uid,
              locationIndex: locIdx,
              text: silentGorge ? 'Silent Gorge' : 'Lynxes blocks',
            });
          } else {
            const allies = getLaneCards(currentLoc, side).filter(
              (a) => a.uid !== card.uid && a.revealed
            );
            for (const ally of allies) {
              applyPowerDelta(state, ally, 1, locIdx, evs, 'Acrobat +1');
            }
          }
        }

        // Card's On Reveal ability
        if (def.abilityType === 'on_reveal') {
          if (onRevealBlocked) {
            if (def.faction !== 'acrobats') {
              state.eventSeq += 1;
              evs.push({
                id: state.eventSeq,
                kind: 'blocked',
                cardUid: card.uid,
                locationIndex: locIdx,
                text: silentGorge ? 'Silent Gorge' : 'Lynxes blocks',
              });
            }
          } else {
            const enemySide = otherPlayer(side);
            const enemyCardsHere = getLaneCards(currentLoc, enemySide).filter((c) => c.revealed);
            const allyCardsHere = getLaneCards(currentLoc, side).filter(
              (c) => c.uid !== card.uid && c.revealed
            );

            switch (def.id) {
              case 'snake': {
                if (enemyCardsHere.length > 0) {
                  const target = enemyCardsHere[Math.floor(Math.random() * enemyCardsHere.length)];
                  applyPowerDelta(state, target, -1, locIdx, evs, 'Snake -1');
                }
                break;
              }
              case 'crocodile': {
                if (enemyCardsHere.length > 0) {
                  applyPowerDelta(state, card, 4, locIdx, evs, 'Croc +4');
                }
                break;
              }
              case 'octopus': {
                const candidates = enemyCardsHere.filter(
                  (e) => getEffectiveCost(state, e) <= 2
                );
                if (candidates.length > 0) {
                  const target = candidates[Math.floor(Math.random() * candidates.length)];
                  const opens = openLocationsFor(state, enemySide, locIdx);
                  if (opens.length > 0) {
                    const dest = opens[Math.floor(Math.random() * opens.length)];
                    performMoveWithTriggers(state, target, locIdx, dest.index, evs, false);
                    applyPowerDelta(state, target, -1, dest.index, evs, 'Octopus -1');
                  }
                }
                break;
              }
              case 'wolves': {
                const hordeInHand = state.hands[side].filter(
                  (h) => ANIMALS_BY_ID[h.defId].faction === 'horde'
                );
                if (hordeInHand.length > 0) {
                  hordeInHand.sort((a, b) => getEffectiveCost(state, a) - getEffectiveCost(state, b));
                  const swapIn = hordeInHand[0];
                  const handIdx = state.hands[side].findIndex((h) => h.uid === swapIn.uid);
                  const laneArr = getLaneCards(currentLoc, side);
                  const laneIdx = laneArr.findIndex((c) => c.uid === card.uid);
                  if (handIdx !== -1 && laneIdx !== -1) {
                    state.hands[side].splice(handIdx, 1);
                    swapIn.revealed = true;
                    swapIn.stagedThisRound = false;
                    swapIn.playedRound = state.round;
                    swapIn.flashKey = (swapIn.flashKey ?? 0) + 1;
                    laneArr[laneIdx] = swapIn;

                    card.revealed = false;
                    card.stagedThisRound = false;
                    card.playedRound = undefined;
                    state.hands[side].push(card);

                    state.eventSeq += 1;
                    evs.push({
                      id: state.eventSeq,
                      kind: 'summon',
                      cardUid: swapIn.uid,
                      locationIndex: locIdx,
                      player: side,
                      text: `Swapped in ${ANIMALS_BY_ID[swapIn.defId].name}!`,
                    });
                  }
                }
                break;
              }
              case 'hyenas': {
                const laneArr = getLaneCards(currentLoc, side);
                if (laneArr.length < MAX_CARDS_PER_LANE) {
                  const copy = makeCard(state, 'hyenas', side, card.costMod);
                  copy.powerMod = card.powerMod;
                  copy.powerHistory = card.powerHistory
                    ? card.powerHistory.map((h) => ({ ...h }))
                    : [];
                  copy.revealed = true;
                  copy.isCopy = true;
                  copy.playedRound = state.round;
                  copy.flashKey = 1;
                  laneArr.push(copy);
                  const copyPower = getCardComputed(state, copy, locIdx).effectivePower;
                  state.eventSeq += 1;
                  evs.push({
                    id: state.eventSeq,
                    kind: 'summon',
                    cardUid: copy.uid,
                    locationIndex: locIdx,
                    player: side,
                    text: `Exact copy (${copyPower} Pwr)!`,
                  });
                }
                break;
              }
              case 'wild_boars': {
                // Give all other Horde cards anywhere +1 Power (board + hand)
                for (const l of state.locations) {
                  for (const ally of getLaneCards(l, side)) {
                    if (
                      ally.uid !== card.uid &&
                      ally.revealed &&
                      ANIMALS_BY_ID[ally.defId].faction === 'horde'
                    ) {
                      applyPowerDelta(state, ally, 1, l.index, evs, 'Boars +1');
                    }
                  }
                }
                for (const handCard of state.hands[side]) {
                  if (ANIMALS_BY_ID[handCard.defId].faction === 'horde') {
                    handCard.powerMod += 1;
                    if (!handCard.powerHistory) handCard.powerHistory = [];
                    handCard.powerHistory.push({ source: 'Wild Boars', delta: 1 });
                    state.eventSeq += 1;
                    evs.push({
                      id: state.eventSeq,
                      kind: 'buff',
                      cardUid: handCard.uid,
                      player: side,
                      amount: 1,
                      text: `${ANIMALS_BY_ID[handCard.defId].name} +1 (hand)`,
                    });
                  }
                }
                break;
              }
              case 'monkeys': {
                if (enemyCardsHere.length > 0) {
                  applyPowerDelta(
                    state,
                    card,
                    -enemyCardsHere.length,
                    locIdx,
                    evs,
                    `Monkeys -${enemyCardsHere.length}`
                  );
                }
                break;
              }
              case 'mountain_goats': {
                if (state.reserveLocations.length > 0) {
                  const pickIdx = Math.floor(Math.random() * state.reserveLocations.length);
                  const [nextLocId] = state.reserveLocations.splice(pickIdx, 1);
                  const oldName = LOCATIONS_BY_ID[currentLoc.id].name;
                  currentLoc.id = nextLocId;
                  currentLoc.echoClaimed = { p1: false, p2: false };
                  state.eventSeq += 1;
                  evs.push({
                    id: state.eventSeq,
                    kind: 'location_swap',
                    locationIndex: locIdx,
                    text: `${oldName} → ${LOCATIONS_BY_ID[nextLocId].name}`,
                  });
                }
                break;
              }
              case 'raccoons': {
                const enemyAcrobats = enemyCardsHere.filter(
                  (e) => ANIMALS_BY_ID[e.defId].faction === 'acrobats'
                ).length;
                const otherEnemies = enemyCardsHere.length - enemyAcrobats;
                const net = otherEnemies - enemyAcrobats * 2;
                if (enemyAcrobats > 0) {
                  applyPowerDelta(state, card, -enemyAcrobats * 2, locIdx, evs, `-${enemyAcrobats * 2} (Acro)`);
                }
                if (otherEnemies > 0) {
                  applyPowerDelta(state, card, otherEnemies, locIdx, evs, `+${otherEnemies}`);
                }
                if (net === 0 && enemyCardsHere.length === 0) {
                  // No enemies here, no change
                }
                break;
              }
              case 'lions': {
                const targets = enemyCardsHere.filter(
                  (e) => getEffectiveCost(state, e) <= 2
                );
                if (targets.length > 0) {
                  let minCost = Infinity;
                  for (const t of targets) {
                    minCost = Math.min(minCost, getEffectiveCost(state, t));
                  }
                  const lowest = targets.filter((t) => getEffectiveCost(state, t) === minCost);
                  const victim = lowest[Math.floor(Math.random() * lowest.length)];
                  const enemyArr = getLaneCards(currentLoc, enemySide);
                  const vIdx = enemyArr.findIndex((c) => c.uid === victim.uid);
                  if (vIdx !== -1) {
                    enemyArr.splice(vIdx, 1);
                    shake = true;
                    state.eventSeq += 1;
                    evs.push({
                      id: state.eventSeq,
                      kind: 'destroy',
                      cardUid: victim.uid,
                      locationIndex: locIdx,
                      player: enemySide,
                      text: `Destroyed ${ANIMALS_BY_ID[victim.defId].name}!`,
                    });
                  }
                }
                break;
              }
              case 'gorillas': {
                if (allyCardsHere.length > 0) {
                  const victim = allyCardsHere[Math.floor(Math.random() * allyCardsHere.length)];
                  const allyArr = getLaneCards(currentLoc, side);
                  const vIdx = allyArr.findIndex((c) => c.uid === victim.uid);
                  if (vIdx !== -1) {
                    allyArr.splice(vIdx, 1);
                    shake = true;
                    state.eventSeq += 1;
                    evs.push({
                      id: state.eventSeq,
                      kind: 'destroy',
                      cardUid: victim.uid,
                      locationIndex: locIdx,
                      player: side,
                      text: `Destroyed ${ANIMALS_BY_ID[victim.defId].name}!`,
                    });
                  }
                }
                break;
              }
              default:
                break;
            }
          }
        }

        if (evs.length > 0) {
          pushFrame(
            `${def.name}: ${evs.map((e) => e.text).filter(Boolean).slice(0, 2).join(' · ')}`,
            evs,
            shake ? 950 : 750,
            shake,
            card.uid
          );
        }
      }
    }
  }

  // 3) End of Round 3: Highland Ledge triggers
  if (state.round === 3) {
    for (const loc of state.locations) {
      if (loc.revealed && loc.id === 'highland_ledge') {
        const evs: GameEvent[] = [];
        for (const side of [priority, second]) {
          const cards = getLaneCards(loc, side).filter((c) => c.revealed);
          const opens = openLocationsFor(state, side, loc.index);
          if (cards.length > 0 && opens.length > 0) {
            const mover = cards[Math.floor(Math.random() * cards.length)];
            const dest = opens[Math.floor(Math.random() * opens.length)];
            performMoveWithTriggers(state, mover, loc.index, dest.index, evs, false);
          }
        }
        if (evs.length > 0) {
          pushFrame('Highland Ledge shifts cards!', evs, 1100);
        }
      }
    }
  }

  // 4) Clear sneaky flags for cleanliness & hold End-of-Round beat (1.1s)
  for (const loc of state.locations) {
    for (const c of [...loc.p1Cards, ...loc.p2Cards]) {
      c.movedFromLocation = null;
    }
  }

  if (state.round < 4) {
    // Pause 1.1s on the resolved board so players can read final scores before next draft opens
    pushFrame(`Round ${state.round} complete`, [], 1100);

    const nextRound = (state.round + 1) as 2 | 3 | 4;
    if (nextRound === 2) state.locations[1].revealed = true;
    if (nextRound === 3) state.locations[2].revealed = true;

    const advanceEvs: GameEvent[] = [];
    // Round 4 Scavenger Pit start trigger
    if (nextRound === 4) {
      for (const loc of state.locations) {
        if (loc.revealed && loc.id === 'scavenger_pit') {
          for (const side of ['p1', 'p2'] as PlayerId[]) {
            if (state.discardPile.length > 0) {
              const rIdx = Math.floor(Math.random() * state.discardPile.length);
              const [scavId] = state.discardPile.splice(rIdx, 1);
              const scavCard = makeCard(state, scavId, side, -1);
              state.hands[side].push(scavCard);
              state.eventSeq += 1;
              advanceEvs.push({
                id: state.eventSeq,
                kind: 'scavenge',
                player: side,
                cardUid: scavCard.uid,
                locationIndex: loc.index,
                text: `${ANIMALS_BY_ID[scavId].name} (-1 Cost)`,
              });
            }
          }
        }
      }
    }

    openRoundDraft(state, nextRound);
    const nextLocName =
      nextRound <= 3 ? LOCATIONS_BY_ID[state.locations[nextRound - 1].id].name : null;
    const banner = advanceEvs.length > 0
      ? 'Scavenger Pit salvages from Discard!'
      : nextLocName
      ? `Round ${nextRound} — ${nextLocName} revealed!`
      : `Final Round ${nextRound} — Draft!`;
    pushFrame(banner, advanceEvs, advanceEvs.length > 0 ? 1050 : 600);
  } else {
    state.summary = computeMatchSummary(state);
    // Hold 1.1s on the final board, then offer explicit "View Final Results" pause so player can inspect
    pushFrame('Final round resolved — check the board!', [], 1100);
    state.phase = 'post_round';
    state.draft = null;
    pushFrame(
      state.summary.winner === 'draw'
        ? 'Split Crown — Draw!'
        : state.mode === 'ai'
        ? state.summary.winner === 'p1'
          ? 'Victory! Click to view results'
          : 'AI Wins! Click to view results'
        : state.summary.winner === 'p1'
        ? 'Player 1 Wins! Click to view results'
        : 'Player 2 Wins! Click to view results',
      [],
      450
    );
  }

  return frames;
}

export function computeMatchSummary(state: GameState): MatchSummary {
  let p1LocationsWon = 0;
  let p2LocationsWon = 0;
  let p1TotalPower = 0;
  let p2TotalPower = 0;

  const locationScores = state.locations.map((loc) => {
    const s = getLocationScores(state, loc.index, 'all');
    p1TotalPower += s.p1Total;
    p2TotalPower += s.p2Total;
    if (s.winner === 'p1') p1LocationsWon += 1;
    else if (s.winner === 'p2') p2LocationsWon += 1;
    return {
      locationIndex: loc.index,
      locationId: loc.id,
      p1Power: s.p1Total,
      p2Power: s.p2Total,
      winner: s.winner,
    };
  });

  let winner: PlayerId | 'draw' = 'draw';
  let reason: MatchSummary['reason'] = 'draw';

  if (p1LocationsWon > p2LocationsWon) {
    winner = 'p1';
    reason = 'locations';
  } else if (p2LocationsWon > p1LocationsWon) {
    winner = 'p2';
    reason = 'locations';
  } else if (p1TotalPower > p2TotalPower) {
    winner = 'p1';
    reason = 'total_power';
  } else if (p2TotalPower > p1TotalPower) {
    winner = 'p2';
    reason = 'total_power';
  }

  return {
    winner,
    p1LocationsWon,
    p2LocationsWon,
    p1TotalPower,
    p2TotalPower,
    locationScores,
    reason,
  };
}

export function getLocationName(id: LocationId): string {
  return LOCATIONS_BY_ID[id].name;
}
