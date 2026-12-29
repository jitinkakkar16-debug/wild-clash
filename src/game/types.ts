import type { AnimalDef, FactionId } from '../data/animals';
import type { LocationId } from '../data/locations';

export type PlayerId = 'p1' | 'p2';
export type GameMode = 'ai' | 'pvp';

export type GamePhase =
  | 'menu'
  | 'starting_hand'
  | 'draft'
  | 'curtain'
  | 'planning'
  | 'resolving'
  | 'post_round'
  | 'match_end';

export interface PowerHistoryEntry {
  source: string;
  delta: number;
}

export interface CardInstance {
  uid: string;
  defId: string;
  owner: PlayerId;
  /** Persistent Power modifications from On Reveal, moves, buffs, debuffs */
  powerMod: number;
  /** Itemized history of persistent Power changes for Card Inspector */
  powerHistory?: PowerHistoryEntry[];
  /** Cost reduction modifier (e.g., Scavenger Pit -1 Cost) */
  costMod: number;
  /** Whether the card has been revealed on the board */
  revealed: boolean;
  /** Whether staged during current planning turn (not yet locked/revealed) */
  stagedThisRound: boolean;
  /** Which location it was staged from (used if Sneaky moved during planning) */
  movedFromLocation?: number | null;
  /** Whether this card has already used its Round 3 Sneaky move */
  sneakyMoved: boolean;
  /** Round the card was played/summoned */
  playedRound?: number;
  /** Used to mark a summoned copy so UI can show tag */
  isCopy?: boolean;
  /** Snapshot for visual pop animation key */
  flashKey?: number;
}

export interface BoardLocation {
  index: 0 | 1 | 2;
  id: LocationId;
  revealed: boolean;
  p1Cards: CardInstance[];
  p2Cards: CardInstance[];
  /** Tracks whether each player has already triggered Echo Canyon's first-reveal bonus */
  echoClaimed: Record<PlayerId, boolean>;
}

export interface DraftOffer {
  /** Cards currently face-up for this round's draft */
  cards: AnimalDef[];
  /** Order of picks for this round: [firstPicker, secondPicker] */
  pickOrder: [PlayerId, PlayerId];
  /** 0 = first picker's turn, 1 = second picker's turn, 2 = complete */
  pickIndex: number;
  /** Cards already picked this round for visual reveal */
  pickedBy: Partial<Record<string, PlayerId>>;
  /** ID of card discarded after 2nd pick (for brief animation) */
  discardedId: string | null;
}

export interface GameEvent {
  id: number;
  kind:
    | 'flip'
    | 'buff'
    | 'debuff'
    | 'destroy'
    | 'move'
    | 'summon'
    | 'location_swap'
    | 'scavenge'
    | 'draft_pick'
    | 'discard'
    | 'blocked';
  cardUid?: string;
  locationIndex?: number;
  player?: PlayerId;
  amount?: number;
  text?: string;
}

export interface MatchSummary {
  winner: PlayerId | 'draw';
  p1LocationsWon: number;
  p2LocationsWon: number;
  p1TotalPower: number;
  p2TotalPower: number;
  locationScores: Array<{
    locationIndex: number;
    locationId: LocationId;
    p1Power: number;
    p2Power: number;
    winner: PlayerId | 'draw';
  }>;
  reason: 'locations' | 'total_power' | 'draw';
}

export type TurnHistoryAction =
  | { type: 'PLAY'; cardId: string; locIdx: number; costPaid: number }
  | { type: 'MOVE'; cardId: string; fromLocIdx: number; toLocIdx: number };

export interface GameState {
  mode: GameMode;
  phase: GamePhase;
  round: 1 | 2 | 3 | 4;
  /** Who is currently acting during draft or PvP planning */
  activePlayer: PlayerId;
  /** After PvP curtain, which phase to enter */
  curtainTarget: 'draft' | 'planning';
  /** Message shown on PvP privacy curtain */
  curtainLabel: string;
  /** Reveal priority for current round (the player who picked 2nd in draft) */
  revealPriority: PlayerId;
  /** Remaining cards in shared draft deck */
  draftDeck: string[];
  /** Visible discard pile (animal defIds) */
  discardPile: string[];
  /** Unused reserve locations (for Mountain Goats) */
  reserveLocations: LocationId[];
  /** 3 board locations */
  locations: [BoardLocation, BoardLocation, BoardLocation];
  /** Hands */
  hands: Record<PlayerId, CardInstance[]>;
  /** Energy remaining during planning */
  energyRemaining: Record<PlayerId, number>;
  /** Uncommitted action history stack for the active player during Planning */
  turnHistory: TurnHistoryAction[];
  /** Current draft state when phase === 'draft' */
  draft: DraftOffer | null;
  /** Tracks which players have finalized planning this round */
  planningReady: Record<PlayerId, boolean>;
  /** Resolution log / banner message */
  statusBanner: string | null;
  /** Summary when phase === 'match_end' */
  summary: MatchSummary | null;
  /** Monotonic event sequence counter */
  eventSeq: number;
  /** Next UID counter */
  uidSeq: number;
}

export interface ComputedCardPower {
  basePower: number;
  effectivePower: number;
  effectiveCost: number;
  isBuffed: boolean;
  isDebuffed: boolean;
  isLocked: boolean;
  canSneakyMove: boolean;
  faction: FactionId;
}

export type GamePace = 'normal' | 'fast';

export interface CardPowerBreakdown {
  basePower: number;
  effectivePower: number;
  baseCost: number;
  effectiveCost: number;
  items: Array<{ label: string; delta: number }>;
  costNotes: string[];
  statuses: string[];
}

export interface LocationScores {
  p1BaseTotal: number;
  p2BaseTotal: number;
  p1HordeBonus: boolean;
  p2HordeBonus: boolean;
  p1BuffaloesCount: number;
  p2BuffaloesCount: number;
  p1Total: number;
  p2Total: number;
  winner: PlayerId | 'draw';
}
