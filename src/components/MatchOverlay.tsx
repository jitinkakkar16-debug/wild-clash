import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Bot, Crown, Eye, HelpCircle, RotateCcw, Shield, Swords, Users } from 'lucide-react';
import type { GameMode, GameState } from '../game/types';
import { LOCATIONS_BY_ID } from '../data/locations';
import { FACTIONS } from '../data/animals';

interface StartOverlayProps {
  onStart: (mode: GameMode) => void;
  onOpenCodex: () => void;
  onOpenTutorial: () => void;
}

export const StartOverlay: React.FC<StartOverlayProps> = ({
  onStart,
  onOpenCodex,
  onOpenTutorial,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 arena-bg arena-grain overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[460px] rounded-2xl border border-[#d4a656]/55 bg-gradient-to-b from-[#1a2b22]/95 via-[#111c16]/95 to-[#0b120f]/95 shadow-[0_28px_80px_rgba(0,0,0,0.72)] p-5 sm:p-7 flex flex-col items-center text-center gap-4"
      >
        {/* Crest */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-14 h-14 rounded-2xl brass-frame flex items-center justify-center shadow-xl">
            <Swords className="w-7 h-7 text-[#1c1306]" strokeWidth={2.5} />
          </div>
          <h1
            className="text-3xl sm:text-4xl font-black tracking-[0.06em] text-[#f8f0dc] uppercase mt-1 leading-none"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Wild Clash
          </h1>
          <p className="text-xs sm:text-sm text-[#e0d3ba]/80 max-w-[330px] leading-snug">
            4-round tactical animal draft battler. Draft, outsmart reveal priority, and claim 2 of 3 wild locations.
          </p>
        </div>

        {/* 4 Faction Chips */}
        <div className="grid grid-cols-4 gap-1.5 w-full">
          {(['sneaky', 'horde', 'acrobats', 'titans'] as const).map((fid) => {
            const f = FACTIONS[fid];
            return (
              <div
                key={fid}
                className="rounded-lg py-1.5 px-1 border text-center"
                style={{
                  backgroundColor: f.badgeBg,
                  borderColor: `${f.border}77`,
                }}
              >
                <div
                  className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#fff6e5]"
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {f.shortName}
                </div>
                <div className="text-[8.5px] text-white/85 leading-[1.15] mt-0.5">
                  {f.shortPassive}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={() => onStart('ai')}
            className="w-full flex items-center justify-center gap-2.5 h-12 rounded-xl brass-frame text-[#1c1204] font-black text-base uppercase tracking-wider hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-lg"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            <Bot className="w-5 h-5" />
            <span>Play vs AI Bot</span>
          </button>

          <button
            type="button"
            onClick={() => onStart('pvp')}
            className="w-full flex items-center justify-center gap-2.5 h-11 rounded-xl bg-[#203329] hover:bg-[#274033] border border-[#d4a656]/55 text-[#f7eedc] font-bold text-sm uppercase tracking-wider active:scale-[0.98] transition cursor-pointer"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>2P Pass &amp; Play</span>
          </button>

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              id="btn-start-how-to-play"
              onClick={onOpenTutorial}
              className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-amber-500/14 hover:bg-amber-500/22 border border-amber-400/45 text-amber-100 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              <HelpCircle className="w-4 h-4 text-amber-300" />
              <span>How to Play</span>
            </button>

            <button
              type="button"
              onClick={onOpenCodex}
              className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-[#ebe1cd] font-semibold text-xs uppercase tracking-wider transition cursor-pointer"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              <BookOpen className="w-4 h-4 text-amber-200" />
              <span>Codex (20)</span>
            </button>
          </div>
        </div>

        {/* Compact rules summary */}
        <div className="flex items-center justify-center gap-3 text-[10px] text-[#d5c8af]/65 pt-1 border-t border-white/10 w-full">
          <span>Energy: 1→2→3→4</span>
          <span>·</span>
          <span>2nd Pick = Reveals 1st</span>
          <span>·</span>
          <span>R3 Sneaky Move</span>
        </div>
      </motion.div>
    </div>
  );
};

interface CurtainOverlayProps {
  label: string;
  round: number;
  onReveal: () => void;
}

export const CurtainOverlay: React.FC<CurtainOverlayProps> = ({
  label,
  round,
  onReveal,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090f0c]/96 backdrop-blur-md p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-[380px] rounded-2xl border border-[#d4a656]/55 bg-gradient-to-b from-[#1a2921] to-[#0f1713] p-6 text-center flex flex-col items-center gap-4 shadow-2xl"
      >
        <div className="w-14 h-14 rounded-full bg-amber-400/15 border border-amber-300/50 flex items-center justify-center">
          <Shield className="w-7 h-7 text-amber-300" />
        </div>
        <div>
          <div
            className="text-xs uppercase tracking-[0.22em] text-amber-300/85 font-bold"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            Pass Device · Round {round}
          </div>
          <h2
            className="text-2xl font-black text-[#f8f0dc] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {label}
          </h2>
          <p className="text-xs text-[#dfd2b8]/75 mt-1">
            Make sure the other player looks away before revealing your hand.
          </p>
        </div>
        <button
          type="button"
          onClick={onReveal}
          className="w-full flex items-center justify-center gap-2 h-11 rounded-xl brass-frame text-[#1c1204] font-black text-sm uppercase tracking-wider cursor-pointer active:scale-95 transition"
          style={{ fontFamily: 'var(--font-cond)' }}
        >
          <Eye className="w-4 h-4" />
          <span>Ready — Show My Turn</span>
        </button>
      </motion.div>
    </div>
  );
};

interface MatchEndOverlayProps {
  state: GameState;
  onRematch: () => void;
  onMenu: () => void;
}

export const MatchEndOverlay: React.FC<MatchEndOverlayProps> = ({
  state,
  onRematch,
  onMenu,
}) => {
  const s = state.summary;
  if (!s) return null;

  const p1Label = state.mode === 'ai' ? 'You' : 'Player 1';
  const p2Label = state.mode === 'ai' ? 'AI Bot' : 'Player 2';

  const title =
    s.winner === 'draw'
      ? 'Split Crown!'
      : state.mode === 'ai'
      ? s.winner === 'p1'
        ? 'Victory!'
        : 'Defeat!'
      : s.winner === 'p1'
      ? 'Player 1 Wins!'
      : 'Player 2 Wins!';

  const reasonText =
    s.reason === 'locations'
      ? `${Math.max(s.p1LocationsWon, s.p2LocationsWon)} of 3 locations claimed`
      : s.reason === 'total_power'
      ? `Tiebreaker: Total Power (${Math.max(s.p1TotalPower, s.p2TotalPower)} vs ${Math.min(s.p1TotalPower, s.p2TotalPower)})`
      : `Exact tie — ${s.p1TotalPower} Total Power each`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-3">
      <motion.div
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-[460px] rounded-2xl border border-[#d4a656]/65 bg-gradient-to-b from-[#1d2e25] via-[#131f19] to-[#0c1410] p-5 flex flex-col items-center gap-4 shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
      >
        <div className="flex flex-col items-center text-center gap-1">
          <div className="w-14 h-14 rounded-full bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center shadow-[0_0_24px_rgba(245,197,79,0.45)]">
            <Crown className="w-7 h-7 text-amber-300 crown-pulse" fill="#fbbf24" />
          </div>
          <h2
            className="text-3xl font-black uppercase tracking-wide text-[#f8f0dc] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-amber-200/90 font-semibold">{reasonText}</p>
        </div>

        {/* All 3 Location Scores */}
        <div className="w-full flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-widest text-white/55">
            <span className="text-emerald-300">{p1Label}</span>
            <span>Locations ({s.p1LocationsWon}–{s.p2LocationsWon})</span>
            <span className="text-rose-300">{p2Label}</span>
          </div>
          {s.locationScores.map((ls) => {
            const loc = LOCATIONS_BY_ID[ls.locationId];
            return (
              <div
                key={ls.locationIndex}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/35 border border-white/10"
              >
                <div
                  className={`w-10 text-left font-black text-lg leading-none ${
                    ls.winner === 'p1' ? 'text-emerald-300' : 'text-white/70'
                  }`}
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {ls.p1Power}
                </div>
                <div
                  className="text-xs font-extrabold uppercase tracking-wider text-[#f3ebd9] text-center px-1 truncate"
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {loc.name}
                </div>
                <div
                  className={`w-10 text-right font-black text-lg leading-none ${
                    ls.winner === 'p2' ? 'text-rose-300' : 'text-white/70'
                  }`}
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  {ls.p2Power}
                </div>
              </div>
            );
          })}
          {/* Total Power Tiebreaker Row */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-400/35 mt-0.5">
            <span
              className="font-black text-base text-amber-200"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {s.p1TotalPower}
            </span>
            <span
              className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200/90"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              Total Overall Power
            </span>
            <span
              className="font-black text-base text-amber-200"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {s.p2TotalPower}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex gap-2.5">
          <button
            type="button"
            onClick={onRematch}
            className="flex-1 flex items-center justify-center gap-2 h-11 rounded-xl brass-frame text-[#1c1204] font-black text-sm uppercase tracking-wider cursor-pointer hover:brightness-105 active:scale-95 transition"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            <span>Rematch</span>
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="px-4 h-11 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#f3ebd9] font-bold text-sm uppercase tracking-wider cursor-pointer transition"
            style={{ fontFamily: 'var(--font-cond)' }}
          >
            Menu
          </button>
        </div>
      </motion.div>
    </div>
  );
};
