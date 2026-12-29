import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X, Zap } from 'lucide-react';
import { ANIMALS_BY_ID, FACTIONS } from '../data/animals';
import { LOCATIONS_BY_ID } from '../data/locations';
import type { CardInstance, GameState } from '../game/types';
import { getCardPowerBreakdown } from '../game/engine';
import { AnimalEmblem } from './AnimalEmblem';

interface CardInspectorModalProps {
  open: boolean;
  state: GameState;
  card: CardInstance | null;
  locIndex: number | null;
  onClose: () => void;
}

export const CardInspectorModal: React.FC<CardInspectorModalProps> = ({
  open,
  state,
  card,
  locIndex,
  onClose,
}) => {
  if (!open || !card) return null;

  const def = ANIMALS_BY_ID[card.defId];
  const fac = FACTIONS[def.faction];
  const breakdown = getCardPowerBreakdown(state, card, locIndex);
  const loc = locIndex !== null ? state.locations[locIndex] : null;
  const locDef = loc && loc.revealed ? LOCATIONS_BY_ID[loc.id] : null;

  const isBuffed = breakdown.effectivePower > breakdown.basePower;
  const isDebuffed = breakdown.effectivePower < breakdown.basePower;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/72 backdrop-blur-sm p-3"
      >
        <motion.div
          initial={{ scale: 0.92, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px] max-h-[88dvh] flex flex-col rounded-2xl border shadow-[0_28px_80px_rgba(0,0,0,0.8)] overflow-hidden"
          style={{
            background: fac.darkBg,
            borderColor: fac.border,
          }}
        >
          {/* Header with close */}
          <div className="shrink-0 flex items-start justify-between gap-2 p-3.5 pb-2 border-b border-white/12 bg-black/25">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center rounded-xl bg-black/30 border border-white/15 p-1">
                <AnimalEmblem id={def.id} color={fac.color} />
              </div>
              <div className="min-w-0">
                <h2
                  className="text-xl sm:text-2xl font-black text-[#fff8ea] leading-none"
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {def.name}
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  <span
                    className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider border text-[#fff6e5]"
                    style={{
                      backgroundColor: fac.badgeBg,
                      borderColor: `${fac.border}88`,
                    }}
                  >
                    {fac.name}
                  </span>
                  {locDef && (
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-white/10 border border-white/15 text-[#eee3ce]">
                      At {locDef.name}
                    </span>
                  )}
                  {!locDef && (
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-white/10 border border-white/15 text-[#eee3ce]">
                      In Hand
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="shrink-0 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 border border-white/15 flex items-center justify-center text-[#fff8ea] cursor-pointer"
              aria-label="Close card inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 min-h-0 modal-scroll p-3.5 flex flex-col gap-3">
            {/* Stat pills row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-black/35 border border-sky-400/35 p-2 text-center">
                <div className="flex items-center justify-center gap-1 text-[9.5px] uppercase font-bold text-sky-300">
                  <Zap className="w-3 h-3" /> Cost
                </div>
                <div
                  className={`text-2xl font-black leading-none mt-0.5 ${
                    breakdown.effectiveCost < breakdown.baseCost ? 'text-emerald-300' : 'text-white'
                  }`}
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {breakdown.effectiveCost}
                </div>
                {breakdown.effectiveCost !== breakdown.baseCost && (
                  <div className="text-[9px] text-white/55 mt-0.5">Base {breakdown.baseCost}</div>
                )}
              </div>

              <div className="rounded-xl bg-black/35 border border-white/15 p-2 text-center">
                <div className="text-[9.5px] uppercase font-bold text-[#e2d6be]/80">Base Pwr</div>
                <div
                  className="text-2xl font-black leading-none mt-0.5 text-[#f6ead0]"
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {breakdown.basePower}
                </div>
              </div>

              <div
                className={`rounded-xl border p-2 text-center ${
                  isBuffed
                    ? 'bg-emerald-950/70 border-emerald-400/60'
                    : isDebuffed
                    ? 'bg-rose-950/70 border-rose-400/60'
                    : 'bg-black/35 border-amber-400/40'
                }`}
              >
                <div className="text-[9.5px] uppercase font-bold text-white/80">Live Pwr</div>
                <div
                  className={`text-2xl font-black leading-none mt-0.5 ${
                    isBuffed ? 'text-emerald-300' : isDebuffed ? 'text-rose-300' : 'text-amber-200'
                  }`}
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {breakdown.effectivePower}
                </div>
              </div>
            </div>

            {/* Full Ability & Faction Passive */}
            <div className="rounded-xl bg-black/40 border border-white/12 p-3 flex flex-col gap-2">
              <div>
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90">
                  Card Ability
                </div>
                <p className="text-xs sm:text-sm text-[#fff6e5] leading-snug mt-0.5">
                  {def.abilityText}
                </p>
              </div>
              <div className="border-t border-white/10 pt-2">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#e8dcc4]/80">
                  {fac.name} Passive
                </div>
                <p className="text-xs text-[#f0e5cf]/90 leading-snug mt-0.5">
                  {fac.passive}
                </p>
              </div>
            </div>

            {/* Itemized Power Breakdown */}
            <div className="rounded-xl bg-black/40 border border-white/12 p-3">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90 mb-1.5">
                Power Breakdown
              </div>
              <div className="flex flex-col gap-1">
                {breakdown.items.map((item, idx) => (
                  <div
                    key={`${item.label}_${idx}`}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-[#eee3ce]/90">{item.label}</span>
                    <span
                      className={`font-extrabold ${
                        idx === 0
                          ? 'text-[#f6ead0]'
                          : item.delta > 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {idx === 0 ? item.delta : item.delta > 0 ? `+${item.delta}` : item.delta}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between text-xs font-bold border-t border-white/15 pt-1.5 mt-0.5">
                  <span className="text-amber-200 uppercase tracking-wide">Total Live Power</span>
                  <span
                    className={`text-base font-black ${
                      isBuffed ? 'text-emerald-300' : isDebuffed ? 'text-rose-300' : 'text-amber-200'
                    }`}
                    style={{ fontFamily: 'var(--font-cond)' }}
                  >
                    {breakdown.effectivePower}
                  </span>
                </div>
              </div>
              {breakdown.costNotes.length > 1 && (
                <div className="mt-2 pt-2 border-t border-white/10 text-[10.5px] text-sky-200/90">
                  Cost notes: {breakdown.costNotes.join(' · ')}
                </div>
              )}
            </div>

            {/* Active Statuses */}
            {breakdown.statuses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {breakdown.statuses.map((st, idx) => (
                  <span
                    key={`${st}_${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/45 border border-white/20 text-[#f5ebd6]"
                  >
                    <Shield className="w-2.5 h-2.5 text-amber-300" />
                    {st}
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
