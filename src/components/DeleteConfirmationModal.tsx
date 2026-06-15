import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertTriangle, RefreshCcw } from 'lucide-react';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  title: string;
  itemName: string;
  onClose: () => void;
  onConfirm: (softDelete: boolean) => void;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  title,
  itemName,
  onClose,
  onConfirm,
}) => {
  const [softDelete, setSoftDelete] = useState(true);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 shadow-2xl"
        >
          {/* Header Accent */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-orange-500 to-rose-500" />

          {/* Icon and Title */}
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0 rounded-xl bg-orange-500/10 p-3 text-orange-500">
              <Trash2 className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-white tracking-tight">
                {title || 'Confirm Deletion'}
              </h3>
              <p className="mt-1 text-xs text-rose-400 font-mono tracking-tight">
                Target: "{itemName}"
              </p>
            </div>
          </div>

          {/* Delete Option (Soft vs Hard) */}
          <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.02] p-4">
            <div className="flex items-start justify-between space-x-3">
              <div className="flex-1">
                <span className="text-xs font-bold text-white tracking-wide block uppercase text-orange-500">
                  Deletion Method
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {softDelete 
                    ? "Soft Delete moves the item to the Trash tab. You can restore it later anytime." 
                    : "Permanent Delete will erase this item forever. This action CANNOT be undone."}
                </span>
              </div>
            </div>

            {/* Selector Toggles */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                type="button"
                onClick={() => setSoftDelete(true)}
                className={`flex items-center justify-center space-x-1.5 rounded-xl py-2 px-3 text-xs font-semibold border cursor-pointer transition-all ${
                  softDelete
                    ? 'border-orange-500 bg-orange-500/10 text-orange-400'
                    : 'border-white/5 bg-[#080808] text-slate-400 hover:text-white'
                }`}
              >
                <RefreshCcw className="h-3 w-3" />
                <span>Soft Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setSoftDelete(false)}
                className={`flex items-center justify-center space-x-1.5 rounded-xl py-2 px-3 text-xs font-semibold border cursor-pointer transition-all ${
                  !softDelete
                    ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                    : 'border-white/5 bg-[#080808] text-slate-400 hover:text-white'
                }`}
              >
                <AlertTriangle className="h-3 w-3" />
                <span>Permanent</span>
              </button>
            </div>
          </div>

          {/* Dialog Action Buttons */}
          <div className="mt-6 flex items-center justify-end space-x-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-transparent border border-white/5 hover:bg-white/5 rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onConfirm(softDelete);
                onClose();
              }}
              className={`px-4 py-2 text-xs font-semibold text-slate-950 rounded-xl transition-all cursor-pointer ${
                softDelete 
                  ? 'bg-orange-500 hover:bg-orange-400 shadow-lg shadow-orange-500/15'
                  : 'bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/15'
              }`}
            >
              Confirm Delete
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
