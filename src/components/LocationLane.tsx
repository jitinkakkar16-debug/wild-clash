import React from 'react';
import { motion } from 'framer-motion';
import { Crown, EyeOff, Info } from 'lucide-react';
import { LOCATIONS_BY_ID } from '../data/locations';
import type { BoardLocation, CardInstance, GameState, PlayerId } from '../game/types';
import { getCardComputed, getLocationScores, MAX_CARDS_PER_LANE } from '../game/engine';
import { CardView } from './CardView';
import type { FloatingPopup } from './CardView';
import { LocationIcon } from './AnimalEmblem';

interface LocationLaneProps {
  state: GameState;
  loc: BoardLocation;
  viewer: PlayerId; // Bottom player on screen ('p1' vs AI, or activePlayer in PvP)
  dropHover: boolean;
  canDropHere: boolean;
  selectedBoardCardUid: string | null;
  draggingBoardCardUid: string | null;
  spotlightCardUid: string | null;
  flipDuration: number;
  popupsByCard: Record<string, FloatingPopup[]>;
  onLaneClick: (locIndex: number) => void;
  onCardClick: (card: CardInstance, locIndex: number) => void;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, card: CardInstance, locIndex: number) => void;
  onInspectLocation: (locIndex: number) => void;
  onInspectCard: (card: CardInstance, locIndex: number) => void;
  registerLaneRef: (locIndex: number, el: HTMLDivElement | null) => void;
}

export const LocationLane: React.FC<LocationLaneProps> = ({
  state,
  loc,
  viewer,
  dropHover,
  canDropHere,
  selectedBoardCardUid,
  draggingBoardCardUid,
  spotlightCardUid,
  flipDuration,
  popupsByCard,
  onLaneClick,
  onCardClick,
  onCardPointerDown,
  onInspectLocation,
  onInspectCard,
  registerLaneRef,
}) => {
  const def = LOCATIONS_BY_ID[loc.id];
  const enemy: PlayerId = viewer === 'p1' ? 'p2' : 'p1';
  const enemyCards = enemy === 'p1' ? loc.p1Cards : loc.p2Cards;
  const myCards = viewer === 'p1' ? loc.p1Cards : loc.p2Cards;

  // Scores: show revealed + viewer's own staged preview? Only public revealed in main badge to match reveal suspense; show (+staged) indicator if viewer staged cards
  const publicScores = getLocationScores(state, loc.index);
  const myPublicPower = viewer === 'p1' ? publicScores.p1Total : publicScores.p2Total;
  const enemyPublicPower = enemy === 'p1' ? publicScores.p1Total : publicScores.p2Total;
  const myHordeBonus = viewer === 'p1' ? publicScores.p1HordeBonus : publicScores.p2HordeBonus;
  const enemyHordeBonus = enemy === 'p1' ? publicScores.p1HordeBonus : publicScores.p2HordeBonus;
  const myWinning = publicScores.winner === viewer;
  const enemyWinning = publicScores.winner === enemy;

  const isEnemyFull = enemyCards.length >= MAX_CARDS_PER_LANE;
  const isMyFull = myCards.length >= MAX_CARDS_PER_LANE;

  const revealRoundLabel = loc.index === 1 ? 'Reveals R2' : 'Reveals R3';

  return (
    <div
      ref={(el) => registerLaneRef(loc.index, el)}
      onClick={() => onLaneClick(loc.index)}
      className={`relative flex flex-col min-w-0 min-h-0 h-full rounded-[12px] overflow-hidden border transition-all duration-200 ${
        dropHover && canDropHere
          ? 'border-amber-300 ring-2 ring-amber-400/70 bg-amber-500/10'
          : canDropHere
          ? 'border-amber-400/50 bg-[#14221b]/80'
          : 'border-[#c49c54]/30 bg-[#111c17]/75'
      }`}
      style={{
        boxShadow:
          dropHover && canDropHere
            ? '0 0 24px rgba(251, 191, 36, 0.32), inset 0 0 20px rgba(251, 191, 36, 0.12)'
            : 'inset 0 1px 0 rgba(255,244,214,0.08), 0 6px 18px rgba(0,0,0,0.42)',
      }}
    >
      {/* Top Bar: Opponent Score */}
      <div className="shrink-0 flex items-center justify-between px-1.5 sm:px-2.5 h-6 sm:h-7 bg-black/35 border-b border-white/8">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-rose-200/75 truncate">
            {state.mode === 'ai' ? 'AI' : enemy.toUpperCase()}
          </span>
          {enemyHordeBonus && (
            <span className="text-[8px] px-1 rounded bg-amber-500/25 text-amber-300 font-bold border border-amber-400/40 leading-tight">
              +3H
            </span>
          )}
          {isEnemyFull && (
            <span className="hidden sm:inline text-[8px] text-white/45 font-semibold">MAX</span>
          )}
        </div>
        <div
          className={`flex items-center gap-1 px-1.5 sm:px-2 py-0.2 rounded-full font-extrabold text-xs sm:text-sm leading-tight border ${
            enemyWinning
              ? 'bg-amber-400 text-[#1b1204] border-amber-200 shadow-[0_0_10px_rgba(245,197,79,0.5)]'
              : 'bg-black/45 text-[#efe8d8] border-white/15'
          }`}
          style={{ fontFamily: 'var(--font-cond)' }}
        >
          {enemyWinning && <Crown className="w-3 h-3 crown-pulse text-amber-900" fill="#fbbf24" />}
          <span>{enemyPublicPower}</span>
        </div>
      </div>

      {/* Opponent 2x2 Card Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-1 p-1 sm:p-1.5">
        {Array.from({ length: MAX_CARDS_PER_LANE }).map((_, slotIdx) => {
          const card = enemyCards[slotIdx];
          if (!card) {
            return (
              <div
                key={`e_empty_${slotIdx}`}
                className="rounded-[7px] border border-dashed border-white/10 bg-black/15 min-w-0 min-h-0"
              />
            );
          }
          const comp = getCardComputed(state, card, loc.index);
          const showFaceDown = !card.revealed;
          return (
            <div key={card.uid} className="min-w-0 min-h-0 w-full h-full">
              <CardView
                defId={card.defId}
                variant="board"
                power={comp.effectivePower}
                cost={comp.effectiveCost}
                isBuffed={comp.isBuffed}
                isDebuffed={comp.isDebuffed}
                isCostReduced={card.costMod < 0}
                faceDown={showFaceDown}
                spotlight={spotlightCardUid === card.uid}
                flipDuration={flipDuration}
                isLocked={comp.isLocked}
                sneakyMoved={card.sneakyMoved}
                isCopy={card.isCopy}
                popups={popupsByCard[card.uid] ?? []}
                onClick={() => {
                  if (!showFaceDown) onInspectCard(card, loc.index);
                }}
                onInspect={!showFaceDown ? () => onInspectCard(card, loc.index) : undefined}
                className="w-full h-full"
              />
            </div>
          );
        })}
      </div>

      {/* Center Location Banner */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInspectLocation(loc.index);
        }}
        className="shrink-0 relative flex flex-col items-center justify-center px-1.5 sm:px-2 py-1 sm:py-1.5 min-h-[44px] sm:min-h-[52px] border-y text-center transition-colors hover:brightness-110 active:brightness-95 cursor-pointer"
        style={{
          background: loc.revealed
            ? def.bgGradient
            : 'linear-gradient(160deg, #1b2421 0%, #101614 100%)',
          borderColor: loc.revealed ? def.borderColor : 'rgba(180,150,95,0.28)',
        }}
      >
        {loc.revealed ? (
          <>
            <div className="flex items-center justify-center gap-1 w-full">
              <span style={{ color: def.accent }} className="shrink-0">
                <LocationIcon id={loc.id} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </span>
              <span
                className="font-extrabold uppercase tracking-tight sm:tracking-wide text-[#f7f0e0] text-[8.8px] sm:text-[12px] leading-[1.05]"
                style={{ fontFamily: 'var(--font-cond)' }}
              >
                {def.name}
              </span>
              <Info className="w-2.5 h-2.5 text-white/35 hidden sm:inline shrink-0" />
            </div>
            <span className="text-[7.8px] sm:text-[9.5px] leading-[1.15] text-[#e7dcc6]/90 line-clamp-2 mt-0.5">
              {def.shortEffect}
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-0.5">
            <EyeOff className="w-3.5 h-3.5 text-[#c8a665]/65" />
            <span
              className="text-[9px] sm:text-[10.5px] font-bold uppercase tracking-wider text-[#d4b982]/80"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {revealRoundLabel}
            </span>
          </div>
        )}
      </button>

      {/* Player 2x2 Card Grid */}
      <div
        className={`flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-1 p-1 sm:p-1.5 transition-colors ${
          canDropHere ? 'bg-amber-400/5' : ''
        }`}
      >
        {Array.from({ length: MAX_CARDS_PER_LANE }).map((_, slotIdx) => {
          const card = myCards[slotIdx];
          if (!card) {
            return (
              <div
                key={`m_empty_${slotIdx}`}
                className={`rounded-[7px] border border-dashed min-w-0 min-h-0 transition-colors ${
                  dropHover && canDropHere
                    ? 'border-amber-300/75 bg-amber-400/15'
                    : canDropHere
                    ? 'border-amber-300/35 bg-amber-400/5'
                    : 'border-white/10 bg-black/15'
                }`}
              />
            );
          }
          const comp = getCardComputed(state, card, loc.index);
          const isSelectedBoard = selectedBoardCardUid === card.uid;
          const isDraggingThis = draggingBoardCardUid === card.uid;
          const isDraggable =
            state.phase === 'planning' &&
            (card.stagedThisRound || comp.canSneakyMove || card.sneakyMoved);
          return (
            <motion.div
              key={card.uid}
              layout
              animate={{ opacity: isDraggingThis ? 0.25 : 1, scale: isDraggingThis ? 0.94 : 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={`min-w-0 min-h-0 w-full h-full ${isDraggable ? 'touch-none' : ''}`}
            >
              <CardView
                defId={card.defId}
                variant="board"
                power={comp.effectivePower}
                cost={comp.effectiveCost}
                isBuffed={comp.isBuffed}
                isDebuffed={comp.isDebuffed}
                isCostReduced={card.costMod < 0}
                faceDown={false}
                staged={card.stagedThisRound}
                selected={isSelectedBoard}
                spotlight={spotlightCardUid === card.uid}
                flipDuration={flipDuration}
                isLocked={comp.isLocked}
                canSneakyMove={comp.canSneakyMove}
                sneakyMoved={card.sneakyMoved}
                isCopy={card.isCopy}
                popups={popupsByCard[card.uid] ?? []}
                onClick={() => onCardClick(card, loc.index)}
                onInspect={() => onInspectCard(card, loc.index)}
                onPointerDown={(e) => onCardPointerDown(e, card, loc.index)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onInspectCard(card, loc.index);
                }}
                className="w-full h-full"
              />
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Bar: Player Score */}
      <div className="shrink-0 flex items-center justify-between px-1.5 sm:px-2.5 h-6 sm:h-7 bg-black/35 border-t border-white/8">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-200/85 truncate">
            {state.mode === 'ai' ? 'YOU' : viewer.toUpperCase()}
          </span>
          {myHordeBonus && (
            <span className="text-[8px] px-1 rounded bg-amber-500/25 text-amber-300 font-bold border border-amber-400/40 leading-tight">
              +3H
            </span>
          )}
          {isMyFull && (
            <span className="hidden sm:inline text-[8px] text-white/45 font-semibold">MAX</span>
          )}
        </div>
        <div
          className={`flex items-center gap-1 px-1.5 sm:px-2 py-0.2 rounded-full font-extrabold text-xs sm:text-sm leading-tight border ${
            myWinning
              ? 'bg-amber-400 text-[#1b1204] border-amber-200 shadow-[0_0_10px_rgba(245,197,79,0.5)]'
              : 'bg-black/45 text-[#efe8d8] border-white/15'
          }`}
          style={{ fontFamily: 'var(--font-cond)' }}
        >
          {myWinning && <Crown className="w-3 h-3 crown-pulse text-amber-900" fill="#fbbf24" />}
          <span>{myPublicPower}</span>
        </div>
      </div>
    </div>
  );
};
