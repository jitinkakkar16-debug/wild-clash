import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { CardView } from './CardView';

interface DiscardModalProps {
  open: boolean;
  discardPile: string[];
  onClose: () => void;
}

export const DiscardModal: React.FC<DiscardModalProps> = ({
  open,
  discardPile,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3"
        >
          <motion.div
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] max-h-[82dvh] flex flex-col rounded-2xl border border-[#d4a656]/50 bg-gradient-to-b from-[#1a2921] to-[#0f1713] shadow-2xl overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-amber-300" />
                <h2
                  className="text-base sm:text-lg font-extrabold tracking-wide text-[#f7eedc] uppercase"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Discard Pile ({discardPile.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7eedc] cursor-pointer"
                aria-label="Close discard pile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 modal-scroll p-3 sm:p-4">
              {discardPile.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#e0d5bf]/60">
                  No cards have been discarded yet. The unpicked 3rd card from each draft round appears here (visible to both players).
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {discardPile.map((id, i) => (
                    <div key={`${id}_${i}`} className="aspect-[3/4]">
                      <CardView defId={id} variant="codex" className="w-full h-full" />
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
