import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { ANIMALS_BY_ID, FACTIONS } from '../data/animals';
import { LOCATIONS_BY_ID } from '../data/locations';
import type { GameState, PlayerId } from '../game/types';
import { AnimalEmblem, LocationIcon } from './AnimalEmblem';

interface StartingHandOverlayProps {
  state: GameState;
  viewer: PlayerId;
  onStartDraft: () => void;
}

export const StartingHandOverlay: React.FC<StartingHandOverlayProps> = ({
  state,
  viewer,
  onStartDraft,
}) => {
  const hand = state.hands[viewer];
  const loc0 = LOCATIONS_BY_ID[state.locations[0].id];

  const viewerLabel =
    state.mode === 'ai'
      ? 'Your Starting Hand'
      : viewer === 'p1'
      ? 'Player 1 — Starting Hand'
      : 'Player 2 — Starting Hand';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090f0c]/88 backdrop-blur-sm p-2.5 sm:p-5 overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="w-full max-w-[780px] max-h-[96dvh] flex flex-col gap-3 sm:gap-4 rounded-2xl border border-[#d4a656]/55 bg-gradient-to-b from-[#1b2c23]/95 via-[#121e18]/95 to-[#0b130f]/95 shadow-[0_26px_80px_rgba(0,0,0,0.75)] p-3.5 sm:p-5 overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
              <h2
                className="text-lg sm:text-2xl font-black uppercase tracking-wide text-[#f8f0dc]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {viewerLabel}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-[#e6dac3]/85 mt-0.5">
              Review your 3 opening animals to plan faction synergies before Round 1 Draft.
            </p>
          </div>

          {/* Round 1 Location Preview */}
          <div
            className="shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border"
            style={{ background: loc0.bgGradient, borderColor: loc0.borderColor }}
          >
            <span style={{ color: loc0.accent }}>
              <LocationIcon id={loc0.id} className="w-4 h-4" />
            </span>
            <div className="leading-tight">
              <div
                className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#fff6e5]"
                style={{ fontFamily: 'var(--font-cond)' }}
              >
                Loc 1: {loc0.name}
              </div>
              <div className="text-[9px] sm:text-[10px] text-[#e7dcc6]/90">
                {loc0.shortEffect}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Enlarged Starting Cards — Full Untruncated Text */}
        <div className="flex-1 min-h-0 modal-scroll pr-0.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 items-stretch">
            {hand.map((card, idx) => {
              const def = ANIMALS_BY_ID[card.defId];
              const fac = FACTIONS[def.faction];
              return (
                <motion.div
                  key={card.uid}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.09, type: 'spring', stiffness: 280, damping: 24 }}
                  className="relative flex flex-row sm:flex-col rounded-xl border p-2.5 sm:p-3 gap-2.5 sm:gap-2 shadow-lg"
                  style={{
                    background: fac.darkBg,
                    borderColor: fac.border,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2), 0 8px 22px rgba(0,0,0,0.45)`,
                  }}
                >
                  {/* Top / Left artwork + badges */}
                  <div className="relative shrink-0 w-[82px] sm:w-full flex flex-col items-center justify-center pt-5 sm:pt-4 pb-1 sm:pb-1.5">
                    {/* Cost Hex */}
                    <div
                      className="absolute top-0 left-0 w-6 h-[27px] clip-hex bg-gradient-to-br from-sky-300 via-sky-500 to-indigo-800 text-white flex items-center justify-center font-extrabold text-sm shadow"
                      style={{ fontFamily: 'var(--font-cond)' }}
                      title={`Cost ${def.baseCost}`}
                    >
                      {def.baseCost}
                    </div>
                    {/* Power Orb */}
                    <div
                      className="absolute top-0 right-0 w-6 h-6 rounded-full bg-gradient-to-br from-[#f6e8c8] to-[#c99b49] text-[#1f1608] ring-1 ring-[#fff4d6]/70 flex items-center justify-center font-extrabold text-sm shadow"
                      style={{ fontFamily: 'var(--font-cond)' }}
                      title={`Power ${def.basePower}`}
                    >
                      {def.basePower}
                    </div>

                    <div className="w-14 h-14 sm:w-[74px] sm:h-[74px]">
                      <AnimalEmblem id={def.id} color={fac.color} />
                    </div>
                    <span
                      className="mt-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border text-[#fff6e5]"
                      style={{
                        backgroundColor: fac.badgeBg,
                        borderColor: `${fac.border}88`,
                      }}
                    >
                      {fac.name}
                    </span>
                  </div>

                  {/* Card Text — ZERO truncation */}
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5 bg-black/35 rounded-lg p-2 sm:p-2.5 border border-white/10">
                    <div
                      className="text-base sm:text-lg font-black text-[#fff8ea] leading-tight"
                      style={{ fontFamily: 'var(--font-cond)' }}
                    >
                      {def.name}
                    </div>
                    <div
                      className="text-[10px] sm:text-[10.5px] leading-snug font-semibold px-1.5 py-1 rounded border"
                      style={{
                        backgroundColor: fac.badgeBg,
                        borderColor: `${fac.border}55`,
                        color: '#fdf3dc',
                      }}
                    >
                      {fac.shortPassive}
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#f2e8d4] leading-snug">
                      {def.abilityText}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Action Footer */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 border-t border-white/10">
          <div className="text-[10.5px] sm:text-xs text-[#ddd0b8]/75">
            Energy Curve: <strong className="text-sky-200">1 → 2 → 3 → 4</strong> · Round 1 pick order: <strong className="text-amber-200">You 1st → AI 2nd (AI reveals 1st)</strong>
          </div>
          <button
            type="button"
            id="btn-start-round1-draft"
            onClick={onStartDraft}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 h-11 rounded-xl brass-frame text-[#1d1305] font-black text-sm uppercase tracking-wider cursor-pointer hover:brightness-105 active:scale-95 transition shadow-xl"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            <span>Start Round 1 Draft</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};
