import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Crown,
  Gauge,
  HelpCircle,
  Home,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LOCATIONS_BY_ID } from './data/locations';
import type {
  CardInstance,
  GameEvent,
  GameMode,
  GamePace,
  GameState,
  PlayerId,
} from './game/types';
import {
  beginFirstDraft,
  buildRoundResolutionFrames,
  clearTurnHistory,
  createInitialMenuState,
  finishDraftToPlanning,
  getCardComputed,
  getEffectiveCost,
  moveStagedCardToLocation,
  pickDraftCard,
  stageCardToLocation,
  startNewMatch,
  undoAllTurnActions,
  undoLastTurnAction,
  undoSneakyMove,
  unstageCardToHand,
} from './game/engine';
import { chooseBotDraftPick, runBotPlanningTurn } from './game/bot';
import { sound } from './game/audio';
import { Board } from './components/Board';
import { CardView } from './components/CardView';
import type { FloatingPopup } from './components/CardView';
import { HandTray } from './components/HandTray';
import { DraftOverlay } from './components/DraftOverlay';
import { DiscardModal } from './components/DiscardModal';
import { CodexModal } from './components/CodexModal';
import { StartingHandOverlay } from './components/StartingHandOverlay';
import { CardInspectorModal } from './components/CardInspectorModal';
import { TutorialModal } from './components/TutorialModal';
import {
  CurtainOverlay,
  MatchEndOverlay,
  StartOverlay,
} from './components/MatchOverlay';
import { LocationIcon } from './components/AnimalEmblem';
import { ANIMALS_BY_ID } from './data/animals';

const TUTORIAL_STORAGE_KEY = 'wild_clash_tutorial_done';

function readTutorialDone(): boolean {
  try {
    return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeTutorialDone(done: boolean): void {
  try {
    if (done) window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    else window.localStorage.removeItem(TUTORIAL_STORAGE_KEY);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

interface DragPayload {
  source: 'hand' | 'board';
  cardUid: string;
  defId: string;
  power: number;
  cost: number;
  originLoc?: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean; // becomes true after dragging > 6px
}

interface InspectedInfo {
  kind: 'location' | 'card';
  locIndex: number | null;
  card?: CardInstance;
}

export function App() {
  const [state, setState] = useState<GameState>(() => createInitialMenuState());
  const [soundOn, setSoundOn] = useState(true);
  const [pace, setPace] = useState<GamePace>('normal');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialDone, setTutorialDone] = useState<boolean>(() => readTutorialDone());
  const [inspected, setInspected] = useState<InspectedInfo | null>(null);
  const [selectedHandCardUid, setSelectedHandCardUid] = useState<string | null>(null);
  const [selectedBoardCard, setSelectedBoardCard] = useState<{ uid: string; locIndex: number } | null>(null);
  const [drag, setDrag] = useState<DragPayload | null>(null);
  const [dropHoverLoc, setDropHoverLoc] = useState<number | null>(null);
  const [dropToHandHover, setDropToHandHover] = useState(false);
  const [hideDiscardStamp, setHideDiscardStamp] = useState(false);
  const [spotlightCardUid, setSpotlightCardUid] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [popupsByCard, setPopupsByCard] = useState<Record<string, FloatingPopup[]>>({});
  const [toast, setToast] = useState<string | null>(null);

  const laneRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const stateRef = useRef<GameState>(state);
  const paceRef = useRef<GamePace>(pace);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    paceRef.current = pace;
  }, [pace]);

  const isAiThinking =
    state.mode === 'ai' &&
    state.phase === 'draft' &&
    Boolean(state.draft) &&
    state.draft!.pickIndex < 2 &&
    state.draft!.pickOrder[state.draft!.pickIndex] === 'p2';

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const showToast = useCallback((msg: string, ms = 1900) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearTimers]);

  useEffect(() => {
    sound.enabled = soundOn;
  }, [soundOn]);

  const viewer: PlayerId = state.mode === 'ai' ? 'p1' : state.activePlayer;

  const pushPopupsFromEvents = useCallback((events: GameEvent[]) => {
    const newEntries: Array<{ uid: string; popup: FloatingPopup }> = [];
    for (const ev of events) {
      if (ev.kind === 'flip') sound.flipReveal();
      else if (ev.kind === 'buff' || ev.kind === 'scavenge' || ev.kind === 'summon') sound.buffChime();
      else if (ev.kind === 'debuff' || ev.kind === 'blocked') sound.debuffZap();
      else if (ev.kind === 'destroy') sound.destroyCrunch();
      else if (ev.kind === 'draft_pick') sound.draftPick();

      if (ev.cardUid && ev.text) {
        const tone: FloatingPopup['tone'] =
          ev.kind === 'buff' || ev.kind === 'scavenge' || ev.kind === 'summon'
            ? 'buff'
            : ev.kind === 'debuff'
            ? 'debuff'
            : ev.kind === 'destroy'
            ? 'destroy'
            : ev.kind === 'blocked'
            ? 'blocked'
            : 'info';
        if (ev.kind !== 'flip') {
          newEntries.push({
            uid: ev.cardUid,
            popup: { id: ev.id, text: ev.text, tone },
          });
        }
      }
    }

    if (newEntries.length > 0) {
      setPopupsByCard((prev) => {
        const next = { ...prev };
        for (const item of newEntries) {
          next[item.uid] = [...(next[item.uid] ?? []), item.popup];
        }
        return next;
      });
      const tid = window.setTimeout(() => {
        const ids = new Set(newEntries.map((n) => n.popup.id));
        setPopupsByCard((prev) => {
          const next: Record<string, FloatingPopup[]> = {};
          for (const [k, list] of Object.entries(prev)) {
            const filtered = list.filter((p) => !ids.has(p.id));
            if (filtered.length > 0) next[k] = filtered;
          }
          return next;
        });
      }, 950);
      timersRef.current.push(tid);
    }
  }, []);

  const handleStart = useCallback(
    (mode: GameMode) => {
      clearTimers();
      setSelectedHandCardUid(null);
      setSelectedBoardCard(null);
      setInspected(null);
      setDiscardOpen(false);
      setPopupsByCard({});
      setHideDiscardStamp(false);
      setSpotlightCardUid(null);
      sound.draftPick();
      setState(startNewMatch(mode));
    },
    [clearTimers]
  );

  const handleDraftPick = useCallback(
    (animalId: string) => {
      const prev = stateRef.current;
      if (prev.phase !== 'draft' || !prev.draft) return;
      const { state: next, events, draftComplete } = pickDraftCard(prev, animalId);
      if (next === prev) return;
      stateRef.current = next;
      const mult = paceRef.current === 'fast' ? 0.5 : 1;

      if (draftComplete) {
        // Beat 2: Highlight 2nd pick (e.g. AI Bot's pick) for 900ms before showing Discard stamp
        setHideDiscardStamp(true);
        setState(next);
        sound.draftPick();
        const pickOnlyEvents = events.filter((e) => e.kind !== 'discard');
        pushPopupsFromEvents(pickOnlyEvents);

        const discardBeatTimer = window.setTimeout(() => {
          setHideDiscardStamp(false);
          const finishTimer = window.setTimeout(() => {
            setState((cur) => (cur.phase === 'draft' ? finishDraftToPlanning(cur) : cur));
          }, Math.round(800 * mult));
          timersRef.current.push(finishTimer);
        }, Math.round(900 * mult));
        timersRef.current.push(discardBeatTimer);
      } else {
        setHideDiscardStamp(false);
        setState(next);
        sound.draftPick();
        pushPopupsFromEvents(events);
      }
    },
    [pushPopupsFromEvents]
  );

  const draftPickIndex = state.draft?.pickIndex ?? -1;

  // Trigger AI Draft pick automatically with readable beat after player's pick
  useEffect(() => {
    if (!isAiThinking) return;
    const mult = paceRef.current === 'fast' ? 0.5 : 1;
    const delay = draftPickIndex === 0 ? Math.round(650 * mult) : Math.round(700 * mult);
    const tid = window.setTimeout(() => {
      const pick = chooseBotDraftPick(stateRef.current, 'p2');
      if (pick) handleDraftPick(pick);
    }, delay);
    timersRef.current.push(tid);
    return () => window.clearTimeout(tid);
  }, [isAiThinking, draftPickIndex, state.round, handleDraftPick]);

  const playResolutionFrames = useCallback(
    (startingState: GameState) => {
      const frames = buildRoundResolutionFrames(startingState);
      if (frames.length === 0) return;
      setSelectedHandCardUid(null);
      setSelectedBoardCard(null);
      const mult = paceRef.current === 'fast' ? 0.5 : 1;

      let elapsed = Math.round(240 * mult);
      frames.forEach((frame, idx) => {
        const scaledDelay = Math.round(frame.delayMs * mult);
        const tid = window.setTimeout(() => {
          setState(frame.state);
          setSpotlightCardUid(frame.spotlightCardUid ?? null);
          if (frame.banner) showToast(frame.banner, Math.max(950, scaledDelay + 320));
          if (frame.events.length > 0) pushPopupsFromEvents(frame.events);
          if (frame.shake) {
            setShake(true);
            const st = window.setTimeout(() => setShake(false), 440);
            timersRef.current.push(st);
          }
          if (idx === frames.length - 1) {
            setSpotlightCardUid(null);
            if (frame.state.phase === 'post_round' && frame.state.summary) {
              if (frame.state.summary.winner === 'p1' || frame.state.summary.winner === 'draw') {
                sound.victoryFanfare();
              } else {
                sound.defeatTone();
              }
            }
          }
        }, elapsed);
        timersRef.current.push(tid);
        elapsed += scaledDelay;
      });
    },
    [pushPopupsFromEvents, showToast]
  );

  const handleUndo = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== 'planning' || cur.turnHistory.length === 0) return;
    const next = undoLastTurnAction(cur);
    if (next === cur) return;
    stateRef.current = next;
    setState(next);
    setSelectedHandCardUid(null);
    setSelectedBoardCard(null);
    sound.draftPick();
    showToast('Undid last action', 1100);
  }, [showToast]);

  const handleUndoAll = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== 'planning' || cur.turnHistory.length === 0) return;
    const count = cur.turnHistory.length;
    const next = undoAllTurnActions(cur);
    if (next === cur) return;
    stateRef.current = next;
    setState(next);
    setSelectedHandCardUid(null);
    setSelectedBoardCard(null);
    sound.draftPick();
    showToast(`Undid ${count} action${count > 1 ? 's' : ''}`, 1200);
  }, [showToast]);

  // Keyboard shortcut: Z or Ctrl+Z / Cmd+Z to Undo during Planning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.altKey) {
        if (stateRef.current.phase !== 'planning' || stateRef.current.turnHistory.length === 0) return;
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  const handleEndTurn = useCallback(() => {
    if (state.phase !== 'planning') return;
    setSelectedHandCardUid(null);
    setSelectedBoardCard(null);
    const locked = clearTurnHistory(state);

    if (state.mode === 'ai') {
      sound.snapDrop();
      const afterBot = runBotPlanningTurn(locked, 'p2');
      playResolutionFrames(afterBot);
      return;
    }

    // 2P Pass & Play
    if (state.activePlayer === 'p1') {
      sound.snapDrop();
      setState((prev) => ({
        ...clearTurnHistory(prev),
        activePlayer: 'p2',
        planningReady: { ...prev.planningReady, p1: true },
        phase: 'curtain',
        curtainTarget: 'planning',
        curtainLabel: `Player 2 — Round ${prev.round} Planning`,
      }));
    } else {
      sound.snapDrop();
      playResolutionFrames(locked);
    }
  }, [playResolutionFrames, state]);

  const handleLaneAction = useCallback(
    (locIndex: number) => {
      if (state.phase !== 'planning') return;
      if (selectedHandCardUid) {
        setState((prev) => {
          const next = stageCardToLocation(prev, viewer, selectedHandCardUid, locIndex);
          if (next !== prev) sound.snapDrop();
          return next;
        });
        setSelectedHandCardUid(null);
        return;
      }
      if (selectedBoardCard) {
        setState((prev) => {
          const next = moveStagedCardToLocation(prev, viewer, selectedBoardCard.uid, locIndex);
          if (next !== prev) sound.snapDrop();
          return next;
        });
        setSelectedBoardCard(null);
      }
    },
    [selectedBoardCard, selectedHandCardUid, state.phase, viewer]
  );

  const handleBoardCardClick = useCallback(
    (card: CardInstance, locIndex: number) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      // Quick click on uncommitted staged card opens Card Inspector (drag to Hand Tray or click Undo to return)
      if (state.phase === 'planning' && card.owner === viewer && card.stagedThisRound) {
        setInspected({ kind: 'card', locIndex, card });
        return;
      }
      if (state.phase === 'planning' && card.owner === viewer) {
        if (state.round === 3 && card.revealed && ANIMALS_BY_ID[card.defId].faction === 'sneaky') {
          if (card.sneakyMoved) {
            setInspected({ kind: 'card', locIndex, card });
            return;
          }
          const comp = getCardComputed(state, card, locIndex);
          if (comp.canSneakyMove) {
            setSelectedHandCardUid(null);
            setSelectedBoardCard((cur) =>
              cur?.uid === card.uid ? null : { uid: card.uid, locIndex }
            );
            showToast('Tap or drag to an open lane to sneak', 1800);
            return;
          }
        }
      }
      setInspected({ kind: 'card', locIndex, card });
    },
    [showToast, state, viewer]
  );

  // Global pointer drag-and-drop listeners
  useEffect(() => {
    if (!drag) return;

    const hitTestLane = (x: number, y: number): number | null => {
      for (let i = 0; i < 3; i++) {
        const el = laneRefs.current[i];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return i;
        }
      }
      return null;
    };

    const hitTestTray = (x: number, y: number): boolean => {
      const el = trayRef.current;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };

    const onMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      const active = drag.active || dist > 6;
      setDrag((cur) => (cur ? { ...cur, x: e.clientX, y: e.clientY, active } : null));
      if (active) {
        const lane = hitTestLane(e.clientX, e.clientY);
        setDropHoverLoc(lane);
        setDropToHandHover(drag.source === 'board' && hitTestTray(e.clientX, e.clientY));
      }
    };

    const onUp = (e: PointerEvent) => {
      if (drag.active) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);

        const targetLane = hitTestLane(e.clientX, e.clientY);
        const overTray = hitTestTray(e.clientX, e.clientY);

        if (drag.source === 'hand' && targetLane !== null) {
          setState((prev) => {
            const next = stageCardToLocation(prev, viewer, drag.cardUid, targetLane);
            if (next !== prev) sound.snapDrop();
            return next;
          });
          setSelectedHandCardUid(null);
        } else if (drag.source === 'board') {
          if (overTray) {
            setState((prev) => {
              const next = unstageCardToHand(prev, viewer, drag.cardUid);
              if (next !== prev) sound.draftPick();
              else return undoSneakyMove(prev, viewer, drag.cardUid);
              return next;
            });
            setSelectedBoardCard(null);
          } else if (targetLane !== null && targetLane !== drag.originLoc) {
            setState((prev) => {
              const next = moveStagedCardToLocation(prev, viewer, drag.cardUid, targetLane);
              if (next !== prev) sound.snapDrop();
              return next;
            });
            setSelectedBoardCard(null);
          }
        }
      }
      setDrag(null);
      setDropHoverLoc(null);
      setDropToHandHover(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, viewer]);

  const handleHandPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, card: CardInstance) => {
      if (state.phase !== 'planning') return;
      const cost = getEffectiveCost(state, card);
      if (cost > state.energyRemaining[viewer]) return;
      const def = ANIMALS_BY_ID[card.defId];
      setDrag({
        source: 'hand',
        cardUid: card.uid,
        defId: card.defId,
        power: Math.max(0, def.basePower + card.powerMod),
        cost,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        active: false,
      });
    },
    [state, viewer]
  );

  const handleBoardPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, card: CardInstance, locIndex: number) => {
      if (state.phase !== 'planning' || card.owner !== viewer) return;
      const comp = getCardComputed(state, card, locIndex);
      if (!card.stagedThisRound && !comp.canSneakyMove && !card.sneakyMoved) return;
      setDrag({
        source: 'board',
        cardUid: card.uid,
        defId: card.defId,
        power: comp.effectivePower,
        cost: comp.effectiveCost,
        originLoc: locIndex,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        active: false,
      });
    },
    [state, viewer]
  );

  const handleSelectHandCard = useCallback(
    (card: CardInstance) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      if (state.phase !== 'planning') {
        setInspected({ kind: 'card', locIndex: null, card });
        return;
      }
      if (selectedHandCardUid === card.uid) {
        // Click while already selected -> open full Card Inspector
        setInspected({ kind: 'card', locIndex: null, card });
        return;
      }
      const cost = getEffectiveCost(state, card);
      if (cost > state.energyRemaining[viewer]) {
        // Unaffordable card -> inspect directly with helpful Energy toast
        showToast(`Need ${cost} Energy`, 1200);
        setInspected({ kind: 'card', locIndex: null, card });
        return;
      }
      setSelectedBoardCard(null);
      setSelectedHandCardUid(card.uid);
    },
    [selectedHandCardUid, showToast, state, viewer]
  );

  // Determine Reveal Priority badge text
  const priorityLabel =
    state.mode === 'ai'
      ? state.revealPriority === 'p1'
        ? 'You Reveal 1st'
        : 'AI Reveals 1st'
      : state.revealPriority === 'p1'
      ? 'P1 Reveals 1st'
      : 'P2 Reveals 1st';

  const hasSneakyAvailable =
    state.phase === 'planning' &&
    state.round === 3 &&
    state.locations.some((loc) => {
      const cards = viewer === 'p1' ? loc.p1Cards : loc.p2Cards;
      return cards.some((c) => getCardComputed(state, c, loc.index).canSneakyMove);
    });

  const hintText = selectedHandCardUid
    ? 'Tap or drop onto a lane'
    : selectedBoardCard
    ? 'Tap another lane to move'
    : hasSneakyAvailable
    ? 'R3: Drag Sneaky cards to move!'
    : state.phase === 'resolving'
    ? 'Resolving cards…'
    : 'Drag or tap cards to play';

  const handleSkipTutorial = useCallback(() => {
    setTutorialDone(true);
    writeTutorialDone(true);
  }, []);

  const handleReplayTutorial = useCallback(() => {
    setTutorialDone(false);
    writeTutorialDone(false);
    showToast('Guided tips turned back on!', 1600);
  }, [showToast]);

  // Mark tutorial completed once the player reaches the end of their first match
  useEffect(() => {
    if (state.phase === 'post_round' && !tutorialDone) {
      writeTutorialDone(true);
    }
  }, [state.phase, tutorialDone]);

  const coachMarkText: string | null =
    tutorialDone || tutorialOpen || discardOpen || codexOpen || Boolean(inspected)
      ? null
      : state.phase === 'starting_hand'
      ? "These 3 animals are yours to start. Tap Start Round 1 Draft when you're ready."
      : state.phase === 'draft' &&
        state.round === 1 &&
        state.draft &&
        state.draft.pickIndex < 2 &&
        !isAiThinking
      ? 'Pick 1 animal to add to your hand. Your opponent picks 1 next, and the leftover card goes to Discard.'
      : state.phase === 'planning' && state.round === 1
      ? state.turnHistory.length > 0 || state.energyRemaining[viewer] === 0
        ? "Ready? Press End Turn to flip both players' cards."
        : 'You have 1 Energy right now. Drag a glowing card into an area — or tap it, then tap an area. Changed your mind? Drag it back or press Undo.'
      : state.phase === 'planning' && state.round === 3 && hasSneakyAvailable
      ? 'Your Sneaky animal can move to another area once this round — drag it to a new lane!'
      : null;

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col arena-bg arena-grain relative select-none">
      {/* Top HUD */}
      <header className="shrink-0 h-11 sm:h-12 px-1.5 sm:px-3 flex items-center justify-between gap-1 sm:gap-1.5 border-b border-[#c49c54]/30 bg-black/35 backdrop-blur-sm z-20">
        {/* Left: Brand & Round */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <span
            className="sm:hidden inline-flex items-center justify-center w-[26px] h-[26px] rounded-md brass-frame text-[#1b1204] text-[9.5px] font-black tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
            aria-label="Wild Clash"
          >
            WC
          </span>
          <span
            className="hidden sm:inline text-base font-black tracking-wider text-[#f7eedc] uppercase whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Wild Clash
          </span>
          <span
            className="shrink-0 px-1.5 sm:px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[9.5px] sm:text-xs font-extrabold text-amber-200 leading-none"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            R{state.round}/4
          </span>
        </div>

        {/* Center: Reveal Priority Badge */}
        <div
          title="Flips first this round"
          aria-label={`${priorityLabel} — flips first this round`}
          className={`shrink-0 inline-flex items-center gap-1 px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-full border text-[9.5px] sm:text-xs font-extrabold uppercase tracking-wide ${
            state.revealPriority === viewer
              ? 'bg-gradient-to-r from-amber-500/30 to-yellow-400/25 border-amber-300/80 text-amber-100 shadow-[0_0_12px_rgba(245,197,79,0.28)]'
              : 'bg-white/8 border-white/15 text-white/75'
          }`}
          style={{ fontFamily: 'var(--font-cond)' }}
        >
          <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-300 shrink-0" fill="#fbbf24" />
          <span className="sm:hidden whitespace-nowrap">
            {state.mode === 'ai'
              ? state.revealPriority === 'p1'
                ? 'You 1st'
                : 'AI 1st'
              : state.revealPriority === 'p1'
              ? 'P1 1st'
              : 'P2 1st'}
          </span>
          <span className="hidden sm:inline whitespace-nowrap">{priorityLabel}</span>
        </div>

        {/* Right: Pace, Discard Pile, Help (?), Codex, Audio, Menu */}
        <div className="flex items-center gap-[3px] sm:gap-1.5 shrink-0">
          <button
            type="button"
            id="btn-pace-toggle"
            onClick={() => setPace((p) => (p === 'normal' ? 'fast' : 'normal'))}
            className={`inline-flex items-center gap-0.5 sm:gap-1 h-[26px] sm:h-8 px-1.5 sm:px-2 rounded-lg border text-[9px] sm:text-xs font-bold cursor-pointer transition whitespace-nowrap ${
              pace === 'fast'
                ? 'bg-sky-500/25 border-sky-300/70 text-sky-100'
                : 'bg-white/8 hover:bg-white/15 border-white/15 text-[#f0e7d6]'
            }`}
            style={{ fontFamily: 'var(--font-cond)' }}
            title="Toggle reveal & draft pacing speed"
          >
            <Gauge className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Pace:</span>
            <span>{pace === 'normal' ? 'Norm' : 'Fast'}</span>
          </button>

          <button
            type="button"
            id="btn-discard-pile"
            onClick={() => setDiscardOpen(true)}
            className="inline-flex items-center gap-0.5 sm:gap-1 h-[26px] sm:h-8 px-1.5 sm:px-2 rounded-lg bg-[#2a1f16]/90 hover:bg-[#3a2a1d] border border-amber-500/40 text-amber-100 text-[9.5px] sm:text-xs font-bold cursor-pointer transition"
            style={{ fontFamily: 'var(--font-cond)' }}
            title="View visible Discard Pile"
          >
            <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />
            <span>{state.discardPile.length}</span>
          </button>

          <button
            type="button"
            id="btn-help-tutorial"
            onClick={() => setTutorialOpen(true)}
            className="inline-flex items-center justify-center h-[26px] w-[26px] sm:h-8 sm:w-8 rounded-lg bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 cursor-pointer transition"
            title="How to Play / Replay Tutorial"
            aria-label="How to Play"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            id="btn-codex"
            onClick={() => setCodexOpen(true)}
            className="inline-flex items-center justify-center h-[26px] w-[26px] sm:h-8 sm:w-8 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-[#f0e7d6] cursor-pointer transition"
            title="Open Codex"
            aria-label="Open Codex"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="inline-flex items-center justify-center h-[26px] w-[26px] sm:h-8 sm:w-8 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-[#f0e7d6] cursor-pointer transition"
            title="Toggle sound"
            aria-label="Toggle sound"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-white/45" />}
          </button>

          <button
            type="button"
            onClick={() => {
              clearTimers();
              setState(createInitialMenuState());
            }}
            className="inline-flex items-center justify-center h-[26px] w-[26px] sm:h-8 sm:w-8 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-[#f0e7d6] cursor-pointer transition"
            title="Main Menu"
            aria-label="Main Menu"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* First-Match Guided Coach Mark Banner (in-flow during planning so zero board overlap!) */}
      <AnimatePresence>
        {coachMarkText && (
          <motion.div
            key={coachMarkText}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={
              state.phase === 'planning'
                ? 'shrink-0 mx-auto w-[calc(100%-12px)] max-w-[1160px] mt-1 rounded-xl border border-amber-300/70 bg-[#112018]/95 shadow-md px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 z-20'
                : `fixed left-1/2 -translate-x-1/2 z-[55] w-[94vw] max-w-[540px] rounded-xl border border-amber-300/75 bg-[#112018]/95 backdrop-blur-md shadow-[0_10px_32px_rgba(0,0,0,0.68)] px-3 py-2 flex items-center justify-between gap-2.5 ${
                    state.phase === 'starting_hand' ? 'top-2.5' : 'top-[50px] sm:top-[54px]'
                  }`
            }
            role="status"
          >
            <div className="flex items-start gap-2 min-w-0">
              <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-[10.5px] sm:text-xs text-[#fff5e0] leading-snug">
                {coachMarkText}
              </p>
            </div>
            <button
              type="button"
              id="btn-skip-tutorial"
              onClick={handleSkipTutorial}
              className="shrink-0 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-200 whitespace-nowrap cursor-pointer transition"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              Skip Tutorial
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 3-Location Side-by-Side Board */}
      <Board
        state={state}
        viewer={viewer}
        draggingActive={Boolean(drag?.active)}
        draggingBoardCardUid={drag?.active && drag.source === 'board' ? drag.cardUid : null}
        dragOriginLoc={drag?.active && drag.source === 'board' ? drag.originLoc ?? null : null}
        dropHoverLoc={dropHoverLoc}
        selectedHandCardUid={selectedHandCardUid}
        selectedBoardCardUid={selectedBoardCard?.uid ?? null}
        selectedBoardCardLoc={selectedBoardCard?.locIndex ?? null}
        spotlightCardUid={spotlightCardUid}
        flipDuration={pace === 'fast' ? 0.28 : 0.55}
        shake={shake}
        popupsByCard={popupsByCard}
        onLaneClick={handleLaneAction}
        onCardClick={handleBoardCardClick}
        onCardPointerDown={handleBoardPointerDown}
        onInspectLocation={(locIndex) => setInspected({ kind: 'location', locIndex })}
        onInspectCard={(card, locIndex) => setInspected({ kind: 'card', locIndex, card })}
        registerLaneRef={(idx, el) => {
          laneRefs.current[idx] = el;
        }}
      />

      {/* Responsive Zero-Clip Hand Tray */}
      <HandTray
        state={state}
        viewer={viewer}
        selectedHandCardUid={selectedHandCardUid}
        draggingCardUid={drag?.active && drag.source === 'hand' ? drag.cardUid : null}
        draggingFromBoard={Boolean(drag?.active && drag.source === 'board')}
        dropToHandHover={dropToHandHover}
        isPlanning={state.phase === 'planning'}
        undoCount={state.turnHistory.length}
        onSelectHandCard={handleSelectHandCard}
        onInspectHandCard={(card) => setInspected({ kind: 'card', locIndex: null, card })}
        onCardPointerDown={handleHandPointerDown}
        onUndo={handleUndo}
        onUndoAll={handleUndoAll}
        onEndTurn={handleEndTurn}
        onCancelSelection={() => {
          setSelectedHandCardUid(null);
          setSelectedBoardCard(null);
        }}
        registerTrayRef={(el) => {
          trayRef.current = el;
        }}
        hintText={hintText}
      />

      {/* Post-Round 4 Final Board Inspection Bar */}
      <AnimatePresence>
        {state.phase === 'post_round' && state.summary && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-[460px] rounded-2xl border border-[#d4a656]/75 bg-[#111e18]/95 backdrop-blur-md shadow-[0_14px_45px_rgba(0,0,0,0.8)] px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div
                className="text-sm sm:text-base font-black uppercase tracking-wide text-amber-200 leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {state.summary.winner === 'draw'
                  ? 'Split Crown!'
                  : state.mode === 'ai'
                  ? state.summary.winner === 'p1'
                    ? 'Victory!'
                    : 'AI Wins!'
                  : state.summary.winner === 'p1'
                  ? 'Player 1 Wins!'
                  : 'Player 2 Wins!'}
              </div>
              <div className="text-[10.5px] sm:text-xs text-[#e8dcc4]/80 mt-0.5 truncate">
                Inspect final board scores &amp; cards before continuing.
              </div>
            </div>
            <button
              type="button"
              id="btn-view-final-results"
              onClick={() => setState((prev) => ({ ...prev, phase: 'match_end' }))}
              className="shrink-0 px-4 h-10 rounded-xl brass-frame text-[#1c1204] font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer hover:brightness-105 active:scale-95 transition whitespace-nowrap"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              View Results
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resolution / Feedback Banner Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="status-toast"
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className="fixed top-[54px] left-1/2 -translate-x-1/2 z-50 pointer-events-none px-3.5 py-1.5 rounded-full bg-black/86 border border-amber-300/65 text-amber-100 text-xs sm:text-sm font-bold shadow-xl whitespace-nowrap max-w-[92vw] truncate"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Drag Ghost */}
      {drag?.active && (
        <div
          className="fixed z-50 pointer-events-none w-[82px] h-[106px] -translate-x-1/2 -translate-y-1/2 shadow-[0_18px_40px_rgba(0,0,0,0.7)] rotate-[-3deg]"
          style={{ left: drag.x, top: drag.y }}
        >
          <CardView
            defId={drag.defId}
            variant="hand"
            power={drag.power}
            cost={drag.cost}
            selected
            className="w-full h-full"
          />
        </div>
      )}

      {/* Location Inspect Popover */}
      <AnimatePresence>
        {inspected?.kind === 'location' && inspected.locIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspected(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] rounded-2xl border border-[#d4a656]/55 bg-[#16231c] p-4 shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>

              {(() => {
                const bl = state.locations[inspected.locIndex];
                const ld = LOCATIONS_BY_ID[bl.id];
                if (!bl.revealed) {
                  return (
                    <div className="text-center py-3">
                      <h3 className="font-black text-lg text-amber-200" style={{ fontFamily: 'var(--font-display)' }}>
                        Hidden Location
                      </h3>
                      <p className="text-xs text-[#e6dac3]/80 mt-1">
                        Reveals at the start of Round {inspected.locIndex + 1}.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-lg bg-black/35 flex items-center justify-center border border-white/15" style={{ color: ld.accent }}>
                        <LocationIcon id={ld.id} className="w-5 h-5" />
                      </div>
                      <h3 className="font-black text-lg text-[#fff6e5]" style={{ fontFamily: 'var(--font-display)' }}>
                        {ld.name}
                      </h3>
                    </div>
                    <p className="text-sm text-[#efe5d1] leading-snug">{ld.effect}</p>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Card Inspector Modal (Hand + Board + Draft Hand) */}
      <CardInspectorModal
        open={Boolean(inspected?.kind === 'card' && inspected.card)}
        state={state}
        card={inspected?.kind === 'card' ? inspected.card ?? null : null}
        locIndex={inspected?.kind === 'card' ? inspected.locIndex : null}
        onClose={() => setInspected(null)}
      />

      {/* Modals & Overlays */}
      {state.phase === 'menu' && (
        <StartOverlay
          onStart={handleStart}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenTutorial={() => setTutorialOpen(true)}
        />
      )}

      {state.phase === 'starting_hand' && (
        <StartingHandOverlay
          state={state}
          viewer={viewer}
          onStartDraft={() => {
            sound.draftPick();
            setState((prev) => beginFirstDraft(prev));
          }}
        />
      )}

      {state.phase === 'draft' && (
        <DraftOverlay
          state={state}
          viewer={viewer}
          onPickCard={handleDraftPick}
          onOpenDiscard={() => setDiscardOpen(true)}
          onInspectHandCard={(card) => setInspected({ kind: 'card', locIndex: null, card })}
          isAiThinking={isAiThinking}
          hideDiscardStamp={hideDiscardStamp}
        />
      )}

      {state.phase === 'curtain' && (
        <CurtainOverlay
          label={state.curtainLabel}
          round={state.round}
          onReveal={() =>
            setState((prev) => ({ ...prev, phase: prev.curtainTarget }))
          }
        />
      )}

      {state.phase === 'match_end' && (
        <MatchEndOverlay
          state={state}
          onRematch={() => handleStart(state.mode)}
          onMenu={() => {
            clearTimers();
            setState(createInitialMenuState());
          }}
        />
      )}

      <DiscardModal
        open={discardOpen}
        discardPile={state.discardPile}
        onClose={() => setDiscardOpen(false)}
      />

      <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onReplayCoachMarks={handleReplayTutorial}
      />
    </div>
  );
}

export default App;
