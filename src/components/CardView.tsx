import React from 'react';
import { motion } from 'framer-motion';
import { Info, Lock, MoveRight, Sparkles } from 'lucide-react';
import { ANIMALS_BY_ID, FACTIONS } from '../data/animals';
import type { AnimalDef } from '../data/animals';
import { AnimalEmblem } from './AnimalEmblem';

export interface FloatingPopup {
  id: number;
  text: string;
  tone: 'buff' | 'debuff' | 'destroy' | 'blocked' | 'info';
}

interface CardViewProps {
  defId: string;
  variant: 'hand' | 'board' | 'draft' | 'codex';
  power?: number;
  cost?: number;
  isBuffed?: boolean;
  isDebuffed?: boolean;
  isCostReduced?: boolean;
  faceDown?: boolean;
  staged?: boolean;
  selected?: boolean;
  spotlight?: boolean;
  flipDuration?: number;
  disabled?: boolean;
  isLocked?: boolean;
  canSneakyMove?: boolean;
  sneakyMoved?: boolean;
  isCopy?: boolean;
  needsEnergy?: number;
  popups?: FloatingPopup[];
  onClick?: () => void;
  onInspect?: () => void;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onContextMenu?: (e: React.MouseEvent<HTMLDivElement>) => void;
  className?: string;
}

export const CardView: React.FC<CardViewProps> = ({
  defId,
  variant,
  power,
  cost,
  isBuffed = false,
  isDebuffed = false,
  isCostReduced = false,
  faceDown = false,
  staged = false,
  selected = false,
  spotlight = false,
  flipDuration = 0.55,
  disabled = false,
  isLocked = false,
  canSneakyMove = false,
  sneakyMoved = false,
  isCopy = false,
  needsEnergy,
  popups = [],
  onClick,
  onInspect,
  onPointerDown,
  onContextMenu,
  className = '',
}) => {
  const def: AnimalDef = ANIMALS_BY_ID[defId];
  const faction = FACTIONS[def.faction];
  const displayPower = power ?? def.basePower;
  const displayCost = cost ?? def.baseCost;

  const powerBg = isBuffed
    ? 'bg-gradient-to-br from-emerald-400 to-emerald-700 text-emerald-950 ring-emerald-200/80'
    : isDebuffed
    ? 'bg-gradient-to-br from-rose-400 to-rose-700 text-white ring-rose-200/80'
    : 'bg-gradient-to-br from-[#f6e8c8] to-[#c99b49] text-[#1f1608] ring-[#fff4d6]/70';

  const costBg = isCostReduced
    ? 'bg-gradient-to-br from-emerald-400 to-teal-700 text-emerald-950'
    : 'bg-gradient-to-br from-sky-300 via-sky-500 to-indigo-800 text-white';

  const borderGlow = spotlight
    ? '0 0 0 2.5px #fde68a, 0 0 26px rgba(251, 191, 36, 0.78)'
    : selected
    ? '0 0 0 2px #fde68a, 0 8px 22px rgba(251, 191, 36, 0.45)'
    : canSneakyMove
    ? `0 0 0 2px ${faction.border}, 0 0 14px ${faction.glow}`
    : staged
    ? '0 0 0 1.5px rgba(251, 191, 36, 0.75), 0 4px 12px rgba(0,0,0,0.5)'
    : `inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 10px rgba(0,0,0,0.48)`;

  const isBoard = variant === 'board';
  const isHand = variant === 'hand';
  const isDraft = variant === 'draft';
  const isCodex = variant === 'codex';

  const cardInnerFront = (
    <div
      className={`absolute inset-0 backface-hidden rounded-[10px] overflow-hidden card-foil border transition-transform ${
        isBoard ? 'rounded-[8px]' : 'rounded-[11px]'
      }`}
      style={{
        background: faction.darkBg,
        borderColor: selected ? '#fde68a' : faction.border,
        boxShadow: borderGlow,
      }}
    >
      {/* Subtle metallic inner frame */}
      <div
        className="absolute inset-[2px] rounded-[7px] pointer-events-none border border-white/12"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 28%, rgba(0,0,0,0.25) 100%)',
        }}
      />

      {/* Cost Hex Badge (top-left) */}
      <div
        className={`absolute z-20 flex items-center justify-center font-extrabold leading-none shadow-md clip-hex ${costBg} ${
          isBoard
            ? 'top-0.5 left-0.5 w-[17px] h-[19px] sm:w-[20px] sm:h-[22px] text-[10px] sm:text-[12px]'
            : isHand
            ? 'top-1 left-1 w-[21px] h-[23px] sm:w-[24px] sm:h-[26px] text-[12px] sm:text-[13px]'
            : 'top-1.5 left-1.5 w-[26px] h-[29px] text-[14px]'
        }`}
        style={{ fontFamily: 'var(--font-cond)' }}
        title={`Cost ${displayCost}`}
      >
        {displayCost}
      </div>

      {/* Live Power Orb (top-right) */}
      <div
        className={`absolute z-20 flex items-center justify-center rounded-full font-extrabold leading-none ring-1 shadow-md ${powerBg} ${
          isBoard
            ? 'top-0.5 right-0.5 w-[18px] h-[18px] sm:w-[21px] sm:h-[21px] text-[11px] sm:text-[13px]'
            : isHand
            ? 'top-1 right-1 w-[22px] h-[22px] sm:w-[25px] sm:h-[25px] text-[13px] sm:text-[14px]'
            : 'top-1.5 right-1.5 w-[28px] h-[28px] text-[15px]'
        }`}
        style={{ fontFamily: 'var(--font-cond)' }}
        title={`Power ${displayPower}`}
      >
        {displayPower}
      </div>

      {/* Content layout varies by variant */}
      {isBoard && (
        <div className="relative z-10 w-full h-full flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-1.5 p-1 pt-4 md:pt-1 md:px-2">
          <div className="w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] md:w-[46px] md:h-[46px] shrink-0 flex items-center justify-center">
            <AnimalEmblem id={def.id} color={faction.color} />
          </div>
          <div className="flex flex-col items-center md:items-start min-w-0 w-full text-center md:text-left">
            <div
              className="font-bold tracking-tight text-[#fff8ea] truncate w-full leading-[1.05] text-[9.5px] sm:text-[11px] md:text-[12.5px]"
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {def.name}
            </div>
            <div className="hidden sm:block text-[8.5px] md:text-[9.5px] leading-[1.1] text-[#e7decb]/85 line-clamp-2 w-full">
              {def.shortAbility}
            </div>
            <div className="flex items-center gap-0.5 mt-0.5">
              {isLocked && (
                <span className="inline-flex items-center gap-0.5 text-[7.5px] sm:text-[8.5px] px-1 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40">
                  <Lock className="w-2 h-2" />
                </span>
              )}
              {sneakyMoved && (
                <span className="inline-flex items-center gap-0.5 text-[7.5px] sm:text-[8.5px] px-1 rounded bg-teal-950/90 text-teal-200 border border-teal-400/50 font-semibold">
                  <MoveRight className="w-2 h-2" />
                  <span className="hidden md:inline">MOVED</span>
                </span>
              )}
              {canSneakyMove && !sneakyMoved && (
                <span className="inline-flex items-center text-[7px] sm:text-[8px] px-1 rounded bg-teal-500/25 text-teal-100 border border-teal-300/60 font-bold uppercase tracking-wider">
                  Move
                </span>
              )}
              {isCopy && (
                <span className="text-[7px] px-1 rounded bg-white/15 text-amber-200 uppercase font-bold">
                  Copy
                </span>
              )}
            </div>
          </div>
          {staged && (
            <div className="absolute bottom-0.5 left-0.5 sm:left-1/2 sm:-translate-x-1/2 px-1 py-0 rounded bg-amber-400/90 text-[#1b1204] text-[6.5px] sm:text-[8px] font-black tracking-wide sm:tracking-wider uppercase leading-[1.25] whitespace-nowrap">
              Staged
            </div>
          )}
        </div>
      )}

      {isHand && (
        <div className="relative z-10 w-full h-full flex flex-col justify-between px-1 pt-[19px] pb-1 sm:px-1.5 sm:pt-6 sm:pb-1.5">
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-[34px] h-[34px] sm:w-[50px] sm:h-[50px]">
              <AnimalEmblem id={def.id} color={faction.color} />
            </div>
          </div>
          <div className="text-center min-w-0 w-full">
            <div
              className={`font-bold text-[#fff8ea] leading-[1.02] truncate ${
                def.name.length > 11
                  ? 'text-[8.5px] sm:text-[10.5px] tracking-tight'
                  : 'text-[10px] sm:text-[12px]'
              }`}
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {def.name}
            </div>
            <div className="text-[7.5px] sm:text-[8.5px] leading-[1.1] text-[#e7decb]/90 line-clamp-2 mt-[1px] min-h-[16px] sm:min-h-[18px]">
              {def.shortAbility}
            </div>
          </div>
        </div>
      )}

      {(isDraft || isCodex) && (
        <div className="relative z-10 w-full h-full flex flex-col justify-between p-1.5 pt-6 sm:p-2.5 sm:pt-7">
          <div className="flex flex-col items-center justify-center flex-1 min-h-0 gap-1">
            <div className={isDraft ? 'w-11 h-11 sm:w-[74px] sm:h-[74px]' : 'w-12 h-12 sm:w-14 sm:h-14'}>
              <AnimalEmblem id={def.id} color={faction.color} />
            </div>
            <span
              className="text-[7.5px] sm:text-[8.5px] font-bold uppercase tracking-wider px-1.5 py-[1px] rounded-full leading-tight"
              style={{
                backgroundColor: faction.badgeBg,
                color: '#fff5e2',
                border: `1px solid ${faction.border}80`,
              }}
            >
              {faction.shortName}
            </span>
          </div>
          <div className="bg-black/40 rounded-lg p-1.5 sm:p-2 border border-white/10 text-center">
            <div
              className={`font-extrabold text-[#fff8ea] leading-[1.05] w-full ${
                def.name.length > 11
                  ? 'text-[11px] sm:text-[13.5px] tracking-tight'
                  : 'text-[12.5px] sm:text-[15px]'
              }`}
              style={{ fontFamily: 'var(--font-cond)' }}
            >
              {def.name}
            </div>
            <p className="text-[8.5px] sm:text-[10.5px] text-[#f0e7d6]/90 leading-[1.18] mt-1 line-clamp-3">
              {isDraft ? def.shortAbility : def.abilityText}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const cardInnerBack = (
    <div
      className={`absolute inset-0 backface-hidden rotate-y-180 overflow-hidden border border-[#b98e46]/80 ${
        isBoard ? 'rounded-[8px]' : 'rounded-[11px]'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #2f4338 0%, #16221c 65%, #0c1410 100%)',
        boxShadow: 'inset 0 0 12px rgba(0,0,0,0.6), 0 4px 10px rgba(0,0,0,0.5)',
      }}
    >
      <div className="absolute inset-1 rounded-[6px] border border-[#d4a656]/45 flex flex-col items-center justify-center">
        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full border border-[#e3b967]/60 flex items-center justify-center bg-[#d4a656]/12">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e7c275]" />
        </div>
        <span
          className="text-[7px] sm:text-[8px] font-extrabold tracking-[0.2em] text-[#e3b967]/80 uppercase mt-1"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          WC
        </span>
      </div>
    </div>
  );

  return (
    <div
      onClick={disabled ? undefined : onClick}
      onPointerDown={disabled ? undefined : onPointerDown}
      onContextMenu={onContextMenu}
      title={needsEnergy !== undefined ? `Needs ${needsEnergy} Energy` : undefined}
      className={`relative perspective-1000 select-none ${
        disabled ? 'opacity-60 grayscale-[0.28] cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <motion.div
        animate={{ rotateY: faceDown ? 180 : 0 }}
        transition={{ duration: flipDuration, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full h-full preserve-3d"
      >
        {cardInnerFront}
        {cardInnerBack}
      </motion.div>

      {/* Subtle Needs X Energy micro-label for unplayable hand cards */}
      {isHand && needsEnergy !== undefined && (
        <div className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 z-20 px-1.5 py-[1px] rounded-full bg-slate-950/90 border border-sky-400/50 text-sky-200 text-[7px] sm:text-[8px] font-bold whitespace-nowrap shadow">
          Needs {needsEnergy} Energy
        </div>
      )}

      {/* Optional compact Inspect button (doesn't interfere with drag or click-to-play) */}
      {onInspect && !faceDown && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onInspect();
          }}
          aria-label={`Inspect ${def.name}`}
          title={`Inspect ${def.name}`}
          className={`absolute z-30 flex items-center justify-center rounded-full bg-black/70 hover:bg-amber-400 text-amber-200 hover:text-[#1b1204] border border-amber-300/60 transition cursor-pointer shadow ${
            isBoard
              ? 'bottom-0.5 right-0.5 w-[15px] h-[15px] sm:w-[17px] sm:h-[17px]'
              : 'top-1 left-1/2 -translate-x-1/2 w-[16px] h-[16px] sm:w-[18px] sm:h-[18px]'
          }`}
        >
          <Info className={isBoard ? 'w-2.5 h-2.5' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} />
        </button>
      )}

      {/* Floating ability / buff / debuff popups */}
      {popups.map((p) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 8, scale: 0.8 }}
          animate={{ opacity: [0, 1, 1, 0], y: -28, scale: 1.08 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 z-40 pointer-events-none px-1.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black whitespace-nowrap shadow-lg border ${
            p.tone === 'buff'
              ? 'bg-emerald-500 text-emerald-950 border-emerald-200'
              : p.tone === 'debuff'
              ? 'bg-rose-600 text-white border-rose-200'
              : p.tone === 'destroy'
              ? 'bg-red-700 text-amber-100 border-amber-300'
              : p.tone === 'blocked'
              ? 'bg-slate-700 text-slate-100 border-slate-400'
              : 'bg-amber-400 text-amber-950 border-amber-100'
          }`}
          style={{ fontFamily: 'var(--font-cond)' }}
        >
          {p.text}
        </motion.div>
      ))}
    </div>
  );
};
