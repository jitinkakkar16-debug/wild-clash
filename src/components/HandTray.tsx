import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CornerUpLeft, Undo2, Zap } from 'lucide-react';
import type { CardInstance, GameState, PlayerId } from '../game/types';
import { getEffectiveCost, getRoundEnergy } from '../game/engine';
import { ANIMALS_BY_ID } from '../data/animals';
import { CardView } from './CardView';

interface HandTrayProps {
  state: GameState;
  viewer: PlayerId;
  selectedHandCardUid: string | null;
  draggingCardUid: string | null;
  draggingFromBoard: boolean;
  dropToHandHover: boolean;
  isPlanning: boolean;
  undoCount: number;
  onSelectHandCard: (card: CardInstance) => void;
  onInspectHandCard: (card: CardInstance) => void;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, card: CardInstance) => void;
  onUndo: () => void;
  onUndoAll: () => void;
  onEndTurn: () => void;
  onCancelSelection: () => void;
  registerTrayRef: (el: HTMLDivElement | null) => void;
  hintText: string;
}

export const HandTray: React.FC<HandTrayProps> = ({
  state,
  viewer,
  selectedHandCardUid,
  draggingCardUid,
  draggingFromBoard,
  dropToHandHover,
  isPlanning,
  undoCount,
  onSelectHandCard,
  onInspectHandCard,
  onCardPointerDown,
  onUndo,
  onUndoAll,
  onEndTurn,
  onCancelSelection,
  registerTrayRef,
  hintText,
}) => {
  const hand = state.hands[viewer];
  const energy = state.energyRemaining[viewer];
  const maxEnergy = getRoundEnergy(state.round);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(360);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => setTrackWidth(el.clientWidth || 360);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isDesktop = trackWidth >= 640;
  const cardW = isDesktop ? 92 : 72;
  const cardH = isDesktop ? 114 : 96;
  const gap = isDesktop ? 8 : 6;

  // Dynamic overlap calculation so ALL cards fit cleanly inside 100% width with ZERO clipping of leftmost card!
  const count = hand.length;
  const available = Math.max(cardW, trackWidth - 10);
  const totalUnoverlapped = count * cardW + Math.max(0, count - 1) * gap;
  const stepX =
    count <= 1
      ? 0
      : totalUnoverlapped <= available
      ? cardW + gap
      : (available - cardW) / (count - 1);
  const totalRowW = count === 0 ? 0 : cardW + Math.max(0, count - 1) * stepX;
  const canUndo = isPlanning && undoCount > 0;

  return (
    <div
      ref={registerTrayRef}
      id="hand-tray-dropzone"
      className={`shrink-0 relative w-full border-t transition-all duration-150 px-2 sm:px-3 pt-1 pb-1.5 sm:py-1.5 ${
        dropToHandHover
          ? 'border-amber-200 bg-amber-500/20 shadow-[0_-6px_30px_rgba(251,191,36,0.42)] ring-2 ring-inset ring-amber-300/80'
          : draggingFromBoard
          ? 'border-amber-300/75 bg-amber-500/10 shadow-[0_-4px_22px_rgba(251,191,36,0.24)] ring-1 ring-inset ring-dashed ring-amber-300/60'
          : 'border-[#c49c54]/30 bg-gradient-to-t from-[#090f0c] via-[#111b16]/95 to-[#15231c]/90'
      }`}
    >
      {/* Floating Drop-to-return badge when dragging a staged card from board */}
      {draggingFromBoard && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider border shadow-lg transition-transform ${
              dropToHandHover
                ? 'bg-amber-300 text-[#1c1204] border-white scale-105'
                : 'bg-[#1f1709]/95 text-amber-200 border-amber-300/70'
            }`}
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            <CornerUpLeft className="w-3 h-3" />
            {dropToHandHover ? 'Release to return' : 'Drop to return'}
          </span>
        </div>
      )}

      <div className="w-full max-w-[1180px] mx-auto flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
        {/* Top bar on mobile / Left Energy panel on desktop */}
        <div className="shrink-0 flex items-center justify-between sm:flex-col sm:items-start sm:justify-center gap-1.5 sm:w-[138px]">
          <div className="flex items-center gap-1.5">
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-900/90 to-indigo-900/80 border border-sky-400/50 shadow-sm"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              <Zap className="w-3.5 h-3.5 text-sky-300" fill="#7dd3fc" />
              <span className="text-xs sm:text-sm font-extrabold text-sky-100 leading-none">
                {energy}/{maxEnergy}
              </span>
            </div>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: maxEnergy }).map((_, i) => (
                <span
                  key={i}
                  className={`w-2 h-2 rounded-full border transition-all ${
                    i < energy
                      ? 'bg-sky-300 border-sky-100 shadow-[0_0_6px_rgba(125,211,252,0.8)]'
                      : 'bg-white/10 border-white/20'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="hidden sm:block text-[10px] text-[#e6dac3]/80 leading-tight line-clamp-2">
            {dropToHandHover ? (
              <span className="text-amber-300 font-semibold flex items-center gap-1">
                <CornerUpLeft className="w-3 h-3" /> Release to return
              </span>
            ) : draggingFromBoard ? (
              <span className="text-amber-200/90 font-semibold">
                Drop here or on another lane
              </span>
            ) : (
              hintText
            )}
          </div>
          {/* Mobile inline Undo + End Turn buttons */}
          <div className="flex items-center gap-1 sm:hidden">
            {selectedHandCardUid && (
              <button
                type="button"
                onClick={onCancelSelection}
                className="px-1.5 h-7 rounded-md bg-white/10 border border-white/20 text-[9.5px] font-bold text-[#f4ecdc]"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              id="btn-undo-mobile"
              disabled={!canUndo}
              onClick={onUndo}
              className="flex items-center gap-0.5 px-2 h-7 rounded-lg font-extrabold text-[10.5px] uppercase tracking-wider bg-[#22332a] hover:bg-[#2c4237] border border-amber-300/45 text-amber-100 disabled:opacity-35 disabled:border-white/15 disabled:text-white/45 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition"
              style={{ fontFamily: 'var(--font-cond)' }}
              title="Undo last action (Z / Ctrl+Z)"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
            {canUndo && undoCount > 1 && (
              <button
                type="button"
                id="btn-undo-all-mobile"
                onClick={onUndoAll}
                className="px-1.5 h-7 rounded-lg font-bold text-[9.5px] uppercase bg-amber-500/15 border border-amber-300/45 text-amber-200 cursor-pointer active:scale-95 transition"
                style={{ fontFamily: 'var(--font-cond)' }}
                title="Undo all staged plays"
              >
                All ({undoCount})
              </button>
            )}
            <button
              type="button"
              id="btn-end-turn-mobile"
              disabled={!isPlanning}
              onClick={onEndTurn}
              className="flex items-center gap-1 px-2.5 h-7 rounded-lg font-extrabold text-[10.5px] uppercase tracking-wider brass-frame text-[#1e1405] disabled:opacity-45 disabled:grayscale cursor-pointer active:scale-95 transition-transform"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              {state.mode === 'pvp' && state.activePlayer === 'p1' ? 'Lock P1' : 'End Turn'}
            </button>
          </div>
        </div>

        {/* Cards Row — guaranteed zero horizontal clipping */}
        <div
          ref={trackRef}
          className="flex-1 min-w-0 relative flex items-center justify-center"
          style={{ height: `${cardH + 8}px` }}
        >
          {count === 0 ? (
            <div className="text-[11px] text-white/40 italic">
              {isPlanning ? 'No cards left in hand' : 'Waiting for next round…'}
            </div>
          ) : (
            <div
              className="relative"
              style={{
                width: `${totalRowW}px`,
                height: `${cardH}px`,
              }}
            >
              {hand.map((card, idx) => {
                const cost = getEffectiveCost(state, card);
                const def = ANIMALS_BY_ID[card.defId];
                const affordable = isPlanning && cost <= energy;
                const isSelected = selectedHandCardUid === card.uid;
                const isDragging = draggingCardUid === card.uid;
                const basePower = def.basePower + card.powerMod;

                return (
                  <motion.div
                    key={card.uid}
                    initial={{ opacity: 0, y: 18, scale: 0.9 }}
                    animate={{
                      opacity: isDragging ? 0.28 : 1,
                      y: isSelected ? -8 : 0,
                      scale: isSelected ? 1.05 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="absolute top-0 touch-none"
                    style={{
                      left: `${idx * stepX}px`,
                      width: `${cardW}px`,
                      height: `${cardH}px`,
                      zIndex: isSelected ? 30 : idx + 1,
                    }}
                  >
                    <CardView
                      defId={card.defId}
                      variant="hand"
                      power={Math.max(0, basePower)}
                      cost={cost}
                      isBuffed={basePower > def.basePower}
                      isDebuffed={basePower < def.basePower}
                      isCostReduced={cost < def.baseCost}
                      selected={isSelected}
                      disabled={isPlanning && !affordable}
                      needsEnergy={isPlanning && !affordable ? cost : undefined}
                      onClick={() => onSelectHandCard(card)}
                      onInspect={() => onInspectHandCard(card)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onInspectHandCard(card);
                      }}
                      onPointerDown={(e) => {
                        if (affordable) onCardPointerDown(e, card);
                      }}
                      className="w-full h-full"
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Undo + End Turn controls */}
        <div className="hidden sm:flex shrink-0 flex-col items-end justify-center gap-1.5 w-[212px]">
          <div className="w-full flex items-center gap-1.5">
            <button
              type="button"
              id="btn-undo-desktop"
              disabled={!canUndo}
              onClick={onUndo}
              className="flex items-center justify-center gap-1 px-3 h-11 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-[#1d2f25] hover:bg-[#274033] border border-amber-300/50 text-amber-100 disabled:opacity-35 disabled:border-white/15 disabled:text-white/45 disabled:cursor-not-allowed active:scale-95 transition cursor-pointer shadow"
              style={{ fontFamily: 'var(--font-cond)' }}
              title="Undo last action (Z / Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              id="btn-end-turn-desktop"
              disabled={!isPlanning}
              onClick={onEndTurn}
              className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-xl font-extrabold text-sm uppercase tracking-wider brass-frame text-[#1e1405] disabled:opacity-45 disabled:grayscale hover:brightness-105 active:scale-95 transition cursor-pointer shadow-lg"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>
                {state.mode === 'pvp' && state.activePlayer === 'p1'
                  ? 'Lock P1'
                  : 'End Turn'}
              </span>
            </button>
          </div>
          <div className="w-full flex items-center justify-between">
            {canUndo && undoCount > 1 ? (
              <button
                type="button"
                id="btn-undo-all"
                onClick={onUndoAll}
                className="text-[10px] font-bold text-amber-300/90 hover:text-amber-200 underline cursor-pointer"
              >
                Undo All ({undoCount})
              </button>
            ) : selectedHandCardUid ? (
              <button
                type="button"
                onClick={onCancelSelection}
                className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
              >
                Cancel selection
              </button>
            ) : (
              <span className="text-[9.5px] text-white/40 font-medium">
                {canUndo ? `${undoCount} staged · Z to undo` : 'Z / Ctrl+Z'}
              </span>
            )}
            <span className="text-[9.5px] text-white/45 uppercase tracking-wider font-semibold">
              {state.round === 4 ? 'Final Round' : `R${state.round} of 4`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
