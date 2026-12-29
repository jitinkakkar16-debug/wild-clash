import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Hand,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { FACTIONS } from '../data/animals';
import { AnimalEmblem } from './AnimalEmblem';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
  onReplayCoachMarks: () => void;
  showReplayOption?: boolean;
}

const SLIDE_COUNT = 4;

export const TutorialModal: React.FC<TutorialModalProps> = ({
  open,
  onClose,
  onReplayCoachMarks,
  showReplayOption = true,
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setStep((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      else if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/78 backdrop-blur-sm p-2.5 sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] max-h-[90dvh] flex flex-col rounded-2xl border border-[#d4a656]/60 bg-gradient-to-b from-[#1b2d23] via-[#132019] to-[#0c1410] shadow-[0_28px_80px_rgba(0,0,0,0.82)] overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="How to Play Wild Clash"
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <HelpCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <h2
                  className="text-base sm:text-xl font-black tracking-wide text-[#f8f0dc] uppercase truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  How to Play
                </h2>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 border border-white/15 text-amber-200">
                  {step + 1} / {SLIDE_COUNT}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f8f0dc] cursor-pointer"
                aria-label="Close How to Play"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Slide Content */}
            <div className="flex-1 min-h-0 modal-scroll p-4 sm:p-5">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="slide-0"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center text-center gap-3.5"
                  >
                    <div className="w-12 h-12 rounded-2xl brass-frame flex items-center justify-center shadow-lg">
                      <Trophy className="w-6 h-6 text-[#1c1204]" strokeWidth={2.5} />
                    </div>
                    <div>
                      <h3
                        className="text-xl sm:text-2xl font-black text-[#fff6e5]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        How You Win
                      </h3>
                      <p className="text-sm text-[#ede2cc]/92 leading-relaxed mt-1.5 max-w-[430px]">
                        Place animals into <strong>3 areas</strong> over <strong>4 rounds</strong>. Win <strong>2 of the 3 areas</strong> by having the bigger total number. If tied, the highest <strong>combined total</strong> across all 3 wins.
                      </p>
                    </div>

                    {/* Visual 3-area mini diagram */}
                    <div className="w-full grid grid-cols-3 gap-2 pt-1">
                      {[
                        { name: 'Area 1', you: 7, foe: 4, win: true },
                        { name: 'Area 2', you: 3, foe: 6, win: false },
                        { name: 'Area 3', you: 9, foe: 5, win: true },
                      ].map((lane) => (
                        <div
                          key={lane.name}
                          className={`rounded-xl p-2.5 border flex flex-col items-center gap-1.5 ${
                            lane.win
                              ? 'bg-emerald-950/55 border-emerald-400/55'
                              : 'bg-black/35 border-white/12'
                          }`}
                        >
                          <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                            Opponent
                          </div>
                          <div
                            className="text-lg font-black text-rose-200 leading-none"
                            style={{ fontFamily: 'var(--font-cond)' }}
                          >
                            {lane.foe}
                          </div>
                          <div className="w-full py-1 rounded bg-white/8 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                            {lane.name}
                          </div>
                          <div
                            className={`flex items-center gap-1 text-lg font-black leading-none ${
                              lane.win ? 'text-emerald-300' : 'text-white/80'
                            }`}
                            style={{ fontFamily: 'var(--font-cond)' }}
                          >
                            {lane.win && <Crown className="w-3.5 h-3.5 text-amber-300" fill="#fbbf24" />}
                            {lane.you}
                          </div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                            {lane.win ? 'You win!' : 'You'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="slide-1"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center gap-3.5"
                  >
                    <div className="text-center">
                      <h3
                        className="text-xl sm:text-2xl font-black text-[#fff6e5]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        How to Read a Card
                      </h3>
                      <p className="text-xs sm:text-sm text-[#ede2cc]/85 mt-1">
                        Every animal card shows the same 4 things:
                      </p>
                    </div>

                    {/* Enlarged Example Card + Callouts */}
                    <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4">
                      {/* Example Card */}
                      <div
                        className="relative w-[156px] shrink-0 rounded-xl border-2 p-2.5 pt-7 shadow-xl"
                        style={{
                          background: FACTIONS.horde.darkBg,
                          borderColor: FACTIONS.horde.border,
                        }}
                      >
                        {/* Cost Hex */}
                        <div
                          className="absolute top-1.5 left-1.5 w-7 h-8 clip-hex bg-gradient-to-br from-sky-300 via-sky-500 to-indigo-800 text-white flex items-center justify-center font-black text-base ring-2 ring-sky-200 shadow-lg"
                          style={{ fontFamily: 'var(--font-cond)' }}
                        >
                          2
                        </div>
                        {/* Power Orb */}
                        <div
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-gradient-to-br from-[#f6e8c8] to-[#c99b49] text-[#1f1608] flex items-center justify-center font-black text-base ring-2 ring-amber-200 shadow-lg"
                          style={{ fontFamily: 'var(--font-cond)' }}
                        >
                          2
                        </div>
                        <div className="flex flex-col items-center">
                          <div className="w-16 h-16">
                            <AnimalEmblem id="wild_boars" color={FACTIONS.horde.color} />
                          </div>
                          <span
                            className="mt-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border text-[#fff6e5]"
                            style={{
                              backgroundColor: FACTIONS.horde.badgeBg,
                              borderColor: FACTIONS.horde.border,
                            }}
                          >
                            Horde
                          </span>
                        </div>
                        <div className="mt-2 rounded-lg bg-black/40 border border-white/10 p-2 text-center">
                          <div
                            className="text-sm font-black text-[#fff8ea]"
                            style={{ fontFamily: 'var(--font-cond)' }}
                          >
                            Wild Boars
                          </div>
                          <p className="text-[10px] text-[#f2e8d4] leading-snug mt-0.5">
                            When it flips: give all your other Horde friends +1 Power.
                          </p>
                        </div>
                      </div>

                      {/* 4 Clear Plain-English Callouts */}
                      <div className="flex-1 flex flex-col gap-2 w-full">
                        <div className="flex items-start gap-2.5 p-2 rounded-xl bg-sky-500/12 border border-sky-400/35">
                          <span className="shrink-0 w-6 h-6 rounded-md bg-sky-500 text-white text-xs font-black flex items-center justify-center">
                            2
                          </span>
                          <div className="text-xs text-[#f0f7ff] leading-snug">
                            <strong>Top-left = Cost.</strong> How much Energy you spend to play it.
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5 p-2 rounded-xl bg-amber-500/12 border border-amber-400/35">
                          <span className="shrink-0 w-6 h-6 rounded-full bg-amber-300 text-[#1b1204] text-xs font-black flex items-center justify-center">
                            2
                          </span>
                          <div className="text-xs text-[#fff7e2] leading-snug">
                            <strong>Top-right = Power.</strong> Points it adds to that area.
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5 p-2 rounded-xl bg-orange-500/12 border border-orange-400/35">
                          <span
                            className="shrink-0 w-6 h-6 rounded-full border border-amber-300"
                            style={{ backgroundColor: FACTIONS.horde.color }}
                          />
                          <div className="text-xs text-[#fff3de] leading-snug">
                            <strong>Color / Group = Animal Family.</strong> Sneaky, Horde, Acrobats, or Titans.
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/8 border border-white/15">
                          <Sparkles className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                          <div className="text-xs text-[#f5ecd9] leading-snug">
                            <strong>Bottom text = Special Trick.</strong> What happens when the card flips!
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="slide-2"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center gap-3.5"
                  >
                    <div className="text-center">
                      <h3
                        className="text-xl sm:text-2xl font-black text-[#fff6e5]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        How Each Round Works
                      </h3>
                      <p className="text-xs sm:text-sm text-[#ede2cc]/85 mt-1">
                        Every match lasts <strong>4 quick rounds</strong> — same 3 steps each time:
                      </p>
                    </div>

                    <div className="w-full flex flex-col gap-2.5">
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-black/35 border border-amber-400/35">
                        <div className="shrink-0 w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center font-black text-amber-200 text-base">
                          1
                        </div>
                        <div className="text-xs sm:text-sm text-[#f4ead6] leading-snug">
                          <div className="font-extrabold text-amber-200 uppercase tracking-wide text-xs sm:text-sm">
                            Step 1 — Draft
                          </div>
                          3 cards open up. Each player picks 1; the leftover card goes to the <strong>Discard Pile</strong>.{' '}
                          <span className="text-amber-100/90 italic">
                            Whoever picks 2nd gets to flip their cards FIRST that round!
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-3 rounded-xl bg-black/35 border border-sky-400/35">
                        <div className="shrink-0 w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-300/60 flex items-center justify-center">
                          <Zap className="w-5 h-5 text-sky-300" />
                        </div>
                        <div className="text-xs sm:text-sm text-[#f4ead6] leading-snug">
                          <div className="font-extrabold text-sky-200 uppercase tracking-wide text-xs sm:text-sm">
                            Step 2 — Place
                          </div>
                          You get <strong>1 Energy</strong> in Round 1, <strong>2</strong> in Round 2, <strong>3</strong> in Round 3, and <strong>4</strong> in Round 4. Drag or tap cards into any area.
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-3 rounded-xl bg-black/35 border border-emerald-400/35">
                        <div className="shrink-0 w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-300/60 flex items-center justify-center">
                          <Hand className="w-5 h-5 text-emerald-300" />
                        </div>
                        <div className="text-xs sm:text-sm text-[#f4ead6] leading-snug">
                          <div className="font-extrabold text-emerald-200 uppercase tracking-wide text-xs sm:text-sm">
                            Step 3 — Flip
                          </div>
                          Press <strong>End Turn</strong>. Both players&rsquo; cards reveal one by one. Changed your mind before that? Drag back or press <strong>Undo</strong>!
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="slide-3"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center gap-3.5"
                  >
                    <div className="text-center">
                      <h3
                        className="text-xl sm:text-2xl font-black text-[#fff6e5]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        The 4 Animal Families
                      </h3>
                      <p className="text-xs sm:text-sm text-[#ede2cc]/85 mt-1">
                        Each family has its own easy special rule:
                      </p>
                    </div>

                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: 'sneaky' as const,
                            label: 'Sneaky (Teal)',
                            animal: 'fox',
                            text: 'Can move to a different area once in Round 3.',
                          },
                          {
                            id: 'horde' as const,
                            label: 'Horde (Amber)',
                            animal: 'wild_boars',
                            text: '+3 bonus points to any area with 2+ Horde animals.',
                          },
                          {
                            id: 'acrobats' as const,
                            label: 'Acrobats (Indigo)',
                            animal: 'monkeys',
                            text: 'When played, give +1 Power to all other friends there.',
                          },
                          {
                            id: 'titans' as const,
                            label: 'Titans (Red)',
                            animal: 'lions',
                            text: 'Their Power cannot be lowered by enemies or traps.',
                          },
                        ]
                      ).map((fam) => {
                        const f = FACTIONS[fam.id];
                        return (
                          <div
                            key={fam.id}
                            className="rounded-xl p-3 border flex items-center gap-3"
                            style={{
                              background: f.darkBg,
                              borderColor: f.border,
                            }}
                          >
                            <div className="w-12 h-12 shrink-0 flex items-center justify-center">
                              <AnimalEmblem id={fam.animal} color={f.color} />
                            </div>
                            <div className="min-w-0">
                              <div
                                className="font-black text-sm uppercase tracking-wide text-[#fff8ea]"
                                style={{ fontFamily: 'var(--font-cond)' }}
                              >
                                {fam.label}
                              </div>
                              <p className="text-xs text-[#f2e8d4]/95 leading-snug mt-0.5">
                                {fam.text}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Navigation */}
            <div className="shrink-0 px-4 py-3 border-t border-white/10 bg-black/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {showReplayOption && (
                  <button
                    type="button"
                    id="btn-replay-tutorial"
                    onClick={() => {
                      setStep(0);
                      onReplayCoachMarks();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-[#ebe0ca] cursor-pointer transition"
                    style={{ fontFamily: 'var(--font-cond)' }}
                    title="Turn first-match guided tips back on"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-300" />
                    <span>Replay Tutorial</span>
                  </button>
                )}
              </div>

              {/* Dots */}
              <div className="hidden sm:flex items-center gap-1.5">
                {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setStep(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === step ? 'w-5 bg-amber-300' : 'w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              {/* Back / Next / Got It! */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  id="btn-tutorial-back"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[#f6edda] text-xs font-bold uppercase tracking-wider disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
                  style={{ fontFamily: 'var(--font-cond)' }}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                {step < SLIDE_COUNT - 1 ? (
                  <button
                    type="button"
                    id="btn-tutorial-next"
                    onClick={() => setStep((s) => Math.min(SLIDE_COUNT - 1, s + 1))}
                    className="inline-flex items-center gap-1 px-4 h-9 rounded-xl brass-frame text-[#1c1204] text-xs font-black uppercase tracking-wider hover:brightness-105 active:scale-95 cursor-pointer transition"
                    style={{ fontFamily: 'var(--font-cond)' }}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    id="btn-tutorial-done"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1 px-4 h-9 rounded-xl brass-frame text-[#1c1204] text-xs font-black uppercase tracking-wider hover:brightness-105 active:scale-95 cursor-pointer transition"
                    style={{ fontFamily: 'var(--font-cond)' }}
                  >
                    <span>Got It!</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
