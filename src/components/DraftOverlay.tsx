import React from 'react';
import { motion } from 'framer-motion';
import { Crown, Info, Trash2 } from 'lucide-react';
import { FACTIONS } from '../data/animals';
import type { CardInstance, GameState, PlayerId } from '../game/types';
import { getEffectiveCost } from '../game/engine';
import { ANIMALS_BY_ID } from '../data/animals';
import { AnimalEmblem } from './AnimalEmblem';

interface DraftOverlayProps {
  state: GameState;
  viewer: PlayerId;
  onPickCard: (animalId: string) => void;
  onOpenDiscard: () => void;
  onInspectHandCard: (card: CardInstance) => void;
  isAiThinking: boolean;
  hideDiscardStamp?: boolean;
}

/**
 * Docked translucent Draft tray so the 3 board locations + played cards remain
 * clearly visible behind/above, while displaying 3 FULL untruncated Draft choices
 * AND the player's current hand strip directly underneath.
 */
export const DraftOverlay: React.FC<DraftOverlayProps> = ({
  state,
  viewer,
  onPickCard,
  onOpenDiscard,
  onInspectHandCard,
  isAiThinking,
  hideDiscardStamp = false,
}) => {
  const draft = state.draft;
  if (!draft) return null;

  const firstPicker = draft.pickOrder[0];
  const secondPicker = draft.pickOrder[1];
  const currentPicker = draft.pickOrder[Math.min(draft.pickIndex, 1)];
  const isHumanTurn =
    draft.pickIndex < 2 &&
    !(state.mode === 'ai' && currentPicker === 'p2') &&
    !isAiThinking;

  const labelFor = (p: PlayerId) =>
    state.mode === 'ai' ? (p === 'p1' ? 'You' : 'AI Bot') : p === 'p1' ? 'P1' : 'P2';

  const turnText =
    draft.pickIndex >= 2
      ? hideDiscardStamp
        ? `${labelFor(secondPicker)} drafted their card!`
        : '3rd card sent to Discard — entering Planning…'
      : isAiThinking || (state.mode === 'ai' && currentPicker === 'p2')
      ? 'AI Bot is choosing…'
      : `${labelFor(currentPicker)}, draft 1 card`;

  const hand = state.hands[viewer];

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-end">
      {/* Gentle dim scrim above so board remains legible and inspectable */}
      <div className="flex-1 min-h-[120px] sm:min-h-[170px] bg-black/22 transition-colors pointer-events-none" />

      {/* Docked Translucent Draft Drawer */}
      <motion.div
        initial={{ y: '100%', opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="pointer-events-auto w-full max-w-[1060px] mx-auto max-h-[78dvh] sm:max-h-[72dvh] flex flex-col rounded-t-2xl border-t border-x border-[#d4a656]/65 bg-gradient-to-b from-[#17261f]/95 via-[#111c17]/97 to-[#0b1310]/98 backdrop-blur-md shadow-[0_-18px_60px_rgba(0,0,0,0.72)] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 px-2.5 sm:px-4 py-2 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-sm sm:text-xl font-black tracking-wide text-[#f8f0dc] uppercase whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Round {state.round} Draft
            </span>
            <span
              className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-xs font-extrabold uppercase bg-sky-500/20 text-sky-200 border border-sky-400/40 whitespace-nowrap"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {state.round} Energy
            </span>
            <span className="hidden md:inline text-xs text-[#e8dcc4]/85 truncate">
              · {turnText}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-1.5 py-0.5 rounded text-[9.5px] sm:text-[10.5px] font-bold uppercase border whitespace-nowrap ${
                draft.pickIndex === 0
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                  : 'bg-white/5 border-white/10 text-white/55'
              }`}
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              1st: {labelFor(firstPicker)}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9.5px] sm:text-[10.5px] font-bold uppercase border whitespace-nowrap ${
                draft.pickIndex === 1
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                  : 'bg-amber-500/10 border-amber-400/35 text-amber-200/90'
              }`}
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              2nd: {labelFor(secondPicker)}
              <Crown className="w-2.5 h-2.5 text-amber-300" />
            </span>

            {/* Quick Discard Pile Peek */}
            <button
              type="button"
              onClick={onOpenDiscard}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#2e2116] hover:bg-[#3f2d1e] border border-amber-400/50 text-amber-100 text-[10px] sm:text-xs font-bold cursor-pointer transition"
              style={{ fontFamily: 'var(--font-cond)' }}
              title="Peek Discard Pile"
            >
              <Trash2 className="w-3 h-3 text-amber-300" />
              <span>Discard ({state.discardPile.length})</span>
            </button>
          </div>

          <div className="w-full md:hidden text-[10.5px] text-amber-100/90 font-medium leading-tight">
            {turnText} · <span className="text-white/55">Deck: {state.draftDeck.length} left</span>
          </div>
        </div>

        {/* 3 Draft Choice Cards — FULL UNTRUNCATED TEXT */}
        <div className="flex-1 min-h-0 modal-scroll px-2 sm:px-4 py-2 sm:py-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 items-stretch">
            {draft.cards.map((animal, idx) => {
              const fac = FACTIONS[animal.faction];
              const pickedBy = draft.pickedBy[animal.id];
              const isDiscarded = !hideDiscardStamp && draft.discardedId === animal.id;
              const disabled = !isHumanTurn || Boolean(pickedBy) || isDiscarded;
              const isMyPick = pickedBy === viewer;
              const isOpponentPick = Boolean(pickedBy) && pickedBy !== viewer;

              return (
                <motion.button
                  key={animal.id}
                  type="button"
                  disabled={disabled}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{
                    opacity: isDiscarded ? 0.42 : 1,
                    y: isDiscarded ? 10 : isMyPick ? -3 : 0,
                    scale: isDiscarded ? 0.96 : isMyPick ? 1.02 : 1,
                  }}
                  transition={{
                    delay: idx * 0.05,
                    type: 'spring',
                    stiffness: 280,
                    damping: 24,
                  }}
                  onClick={() => {
                    if (!disabled) onPickCard(animal.id);
                  }}
                  className={`relative text-left flex flex-row sm:flex-col rounded-xl border-2 p-2 sm:p-2.5 gap-2 transition-all ${
                    disabled ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 hover:brightness-110 active:scale-[0.98]'
                  }`}
                  style={{
                    background: fac.darkBg,
                    borderColor: isMyPick
                      ? '#34d399'
                      : isOpponentPick
                      ? '#fbbf24'
                      : isDiscarded
                      ? '#fb7185'
                      : fac.border,
                    boxShadow: isMyPick
                      ? '0 0 22px rgba(52, 211, 153, 0.5)'
                      : isOpponentPick
                      ? '0 0 22px rgba(251, 191, 36, 0.45)'
                      : '0 6px 18px rgba(0,0,0,0.45)',
                  }}
                >
                  {/* Artwork + Cost/Power Badges */}
                  <div className="relative shrink-0 w-[68px] sm:w-full flex flex-col items-center justify-center pt-4 sm:pt-3 pb-0.5">
                    <div
                      className="absolute top-0 left-0 w-[22px] h-[25px] sm:w-6 sm:h-[27px] clip-hex bg-gradient-to-br from-sky-300 via-sky-500 to-indigo-800 text-white flex items-center justify-center font-extrabold text-xs sm:text-sm shadow"
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {animal.baseCost}
                    </div>
                    <div
                      className="absolute top-0 right-0 w-[22px] h-[22px] sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-[#f6e8c8] to-[#c99b49] text-[#1f1608] ring-1 ring-[#fff4d6]/70 flex items-center justify-center font-extrabold text-xs sm:text-sm shadow"
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {animal.basePower}
                    </div>
                    <div className="w-11 h-11 sm:w-14 sm:h-14">
                      <AnimalEmblem id={animal.id} color={fac.color} />
                    </div>
                    <span
                      className="mt-1 px-1.5 py-[1px] rounded-full text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider border text-[#fff6e5] whitespace-nowrap"
                      style={{ backgroundColor: fac.badgeBg, borderColor: `${fac.border}88` }}
                    >
                      {fac.name}
                    </span>
                  </div>

                  {/* Full Untruncated Name + Faction Passive + Full Ability */}
                  <div className="flex-1 min-w-0 flex flex-col gap-1 bg-black/38 rounded-lg p-1.5 sm:p-2 border border-white/10">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-sm sm:text-base font-black text-[#fff8ea] leading-tight"
                        style={{ fontFamily: 'var(--font-cond)' }}
                      >
                        {animal.name}
                      </span>
                    </div>
                    <div
                      className="text-[9.5px] sm:text-[10px] leading-snug font-semibold px-1.5 py-0.5 rounded border"
                      style={{
                        backgroundColor: fac.badgeBg,
                        borderColor: `${fac.border}55`,
                        color: '#fdf3dc',
                      }}
                    >
                      {fac.shortName}: {fac.shortPassive}
                    </div>
                    <p className="text-[10.5px] sm:text-[11px] text-[#f2e8d4] leading-snug whitespace-normal break-words">
                      {animal.abilityText}
                    </p>
                  </div>

                  {/* Picked / Discarded Status Ribbon */}
                  {pickedBy && (
                    <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-20">
                      <span
                        className={`px-2 py-0.5 rounded-full font-black uppercase tracking-wider text-[9.5px] sm:text-[10.5px] shadow-lg border ${
                          isMyPick
                            ? 'bg-emerald-400 text-emerald-950 border-emerald-100'
                            : 'bg-amber-400 text-amber-950 border-amber-100'
                        }`}
                        style={{ fontFamily: 'var(--font-cond)' }}
                      >
                        {isMyPick ? 'Your Pick' : `${labelFor(pickedBy)} Pick`}
                      </span>
                    </div>
                  )}

                  {isDiscarded && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[10px] bg-black/52 pointer-events-none">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-600 text-white font-black uppercase tracking-wider text-[10px] sm:text-xs shadow-lg border border-rose-200"
                        style={{ fontFamily: 'var(--font-cond)' }}
                      >
                        <Trash2 className="w-3 h-3" />
                        To Discard
                      </span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Current Hand Strip directly beneath Draft choices */}
        <div className="shrink-0 border-t border-[#c49c54]/30 bg-black/50 px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[9.5px] sm:text-[10.5px]">
            <span className="font-bold uppercase tracking-wider text-amber-200/90">
              Your Hand ({hand.length}) — tap to inspect
            </span>
            <span className="hidden md:inline text-white/55">
              Deck: {state.draftDeck.length} left
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {hand.length === 0 ? (
              <span className="text-[10px] text-white/45 italic">Empty hand</span>
            ) : (
              hand.map((card) => {
                const def = ANIMALS_BY_ID[card.defId];
                const fac = FACTIONS[def.faction];
                const cost = getEffectiveCost(state, card);
                const pwr = Math.max(0, def.basePower + card.powerMod);
                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => onInspectHandCard(card)}
                    className="shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-lg border hover:brightness-115 active:scale-95 transition cursor-pointer"
                    style={{
                      background: fac.darkBg,
                      borderColor: `${fac.border}cc`,
                    }}
                  >
                    <span
                      className="w-4 h-4 rounded-sm bg-sky-500/80 text-white text-[9.5px] font-black flex items-center justify-center"
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {cost}
                    </span>
                    <div className="w-5 h-5 shrink-0">
                      <AnimalEmblem id={def.id} color={fac.color} />
                    </div>
                    <span
                      className="text-[10.5px] sm:text-xs font-bold text-[#fff8ea] whitespace-nowrap"
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {def.name}
                    </span>
                    <span
                      className={`text-[10px] font-black ${
                        pwr > def.basePower
                          ? 'text-emerald-300'
                          : pwr < def.basePower
                          ? 'text-rose-300'
                          : 'text-amber-200'
                      }`}
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {pwr}
                    </span>
                    <Info className="w-2.5 h-2.5 text-white/50" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
