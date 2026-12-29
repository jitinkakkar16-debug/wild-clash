import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, MapPin, X } from 'lucide-react';
import { ANIMALS, FACTIONS } from '../data/animals';
import type { FactionId } from '../data/animals';
import { LOCATIONS } from '../data/locations';
import { CardView } from './CardView';
import { LocationIcon } from './AnimalEmblem';

interface CodexModalProps {
  open: boolean;
  onClose: () => void;
}

type CodexTab = 'all' | FactionId | 'locations';

export const CodexModal: React.FC<CodexModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<CodexTab>('all');

  const filteredAnimals =
    tab === 'all'
      ? ANIMALS
      : tab === 'locations'
      ? []
      : ANIMALS.filter((a) => a.faction === tab);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-2.5 sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[820px] max-h-[86dvh] flex flex-col rounded-2xl border border-[#d4a656]/55 bg-gradient-to-b from-[#1a2921] via-[#121d17] to-[#0c1310] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
                <h2
                  className="text-base sm:text-xl font-black tracking-wide text-[#f7eedc] uppercase"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Wild Clash Codex
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7eedc] cursor-pointer"
                aria-label="Close codex"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="shrink-0 flex items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-white/8 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All (20)' },
                  { id: 'sneaky', label: 'Sneaky' },
                  { id: 'horde', label: 'Horde' },
                  { id: 'acrobats', label: 'Acrobats' },
                  { id: 'titans', label: 'Titans' },
                  { id: 'locations', label: 'Locations (6)' },
                ] as Array<{ id: CodexTab; label: string }>
              ).map((item) => {
                const active = tab === item.id;
                const fColor =
                  item.id !== 'all' && item.id !== 'locations'
                    ? FACTIONS[item.id].color
                    : '#d4a656';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border transition cursor-pointer ${
                      active
                        ? 'text-[#1b1204] border-transparent'
                        : 'bg-white/5 text-[#e6dac3]/80 border-white/15 hover:bg-white/10'
                    }`}
                    style={{
                      fontFamily: 'var(--font-cond)',
                      backgroundColor: active ? fColor : undefined,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Faction Passive Banner if filtered */}
            {tab !== 'all' && tab !== 'locations' && (
              <div
                className="shrink-0 mx-3 sm:mx-4 mt-2.5 px-3 py-2 rounded-xl border text-xs text-[#f7eedc]"
                style={{
                  backgroundColor: FACTIONS[tab].badgeBg,
                  borderColor: `${FACTIONS[tab].border}88`,
                }}
              >
                <span className="font-bold uppercase tracking-wide mr-1.5">
                  {FACTIONS[tab].name} Passive:
                </span>
                {FACTIONS[tab].passive}
              </div>
            )}

            {/* Content */}
            <div className="flex-1 min-h-0 modal-scroll p-3 sm:p-4">
              {tab === 'locations' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LOCATIONS.map((loc) => (
                    <div
                      key={loc.id}
                      className="rounded-xl p-3 border flex items-start gap-2.5"
                      style={{
                        background: loc.bgGradient,
                        borderColor: loc.borderColor,
                      }}
                    >
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-black/30 border border-white/15"
                        style={{ color: loc.accent }}
                      >
                        <LocationIcon id={loc.id} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 opacity-60 shrink-0" />
                          <h3
                            className="font-extrabold uppercase tracking-wide text-sm text-[#fff6e5]"
                            style={{ fontFamily: 'var(--font-cond)' }}
                          >
                            {loc.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#e9dec9]/90 leading-snug mt-0.5">
                          {loc.effect}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {filteredAnimals.map((a) => (
                    <div key={a.id} className="aspect-[3/4]">
                      <CardView defId={a.id} variant="codex" className="w-full h-full" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
