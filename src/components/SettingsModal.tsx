import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings2, RotateCcw, BookOpen, X, Shield } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onboardingCompleted: boolean;
  onResetOnboarding: () => void;
  onOpenAbout: () => void;
  autoFixEnabled: boolean;
  setAutoFixEnabled: (value: boolean) => void;
}

export const SettingsModal = ({
  isOpen,
  onClose,
  onboardingCompleted,
  onResetOnboarding,
  onOpenAbout,
  autoFixEnabled,
  setAutoFixEnabled
}: SettingsModalProps) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[105] flex items-center justify-center p-4 sm:p-6 bg-brand-ink/70 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            className="w-full max-w-lg bg-white border-2 border-brand-ink shadow-[10px_10px_0_0_#121212]"
          >
            <div className="px-6 py-5 border-b-2 border-brand-ink flex items-center justify-between bg-brand-bg/60">
              <div className="flex items-center gap-3">
                <Settings2 size={18} className="text-brand-ink" />
                <h2 id="settings-modal-title" className="font-serif italic text-2xl text-brand-ink">
                  Workspace Settings
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close settings"
                className="p-1.5 text-gray-500 hover:text-brand-ink transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Auto-Fix Setting */}
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-brand-line">
                <div className="space-y-1">
                  <div className="font-semibold text-sm text-brand-ink">Heuristic Auto-Fix</div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Automatically repair missing summaries, inferred types, and broken references when ingesting OpenAPI specs.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoFixEnabled}
                  onClick={() => setAutoFixEnabled(!autoFixEnabled)}
                  className={`px-3 py-1.5 border-2 border-brand-ink font-mono text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    autoFixEnabled ? 'bg-brand-accent text-white' : 'bg-white text-gray-600'
                  }`}
                >
                  {autoFixEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Onboarding Reset */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-line">
                <div className="space-y-1">
                  <div className="font-semibold text-sm text-brand-ink">Onboarding Guide</div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Status: {onboardingCompleted ? 'Completed' : 'Not completed yet'}. Reset to launch the step-by-step walkthrough again.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetOnboarding}
                  className="px-4 py-2 border-2 border-brand-ink bg-white text-brand-ink text-xs font-semibold flex items-center justify-center gap-2 hover:bg-brand-ink hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={13} />
                  Reset & Launch
                </button>
              </div>

              {/* Quick link to About */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-line">
                <div className="space-y-1">
                  <div className="font-semibold text-sm text-brand-ink">Documentation & FAQ</div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Read the overview, detailed stage-by-stage manual, and troubleshooting answers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAbout();
                  }}
                  className="px-4 py-2 border-2 border-brand-ink bg-brand-bg text-brand-ink text-xs font-semibold flex items-center justify-center gap-2 hover:bg-brand-accent hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <BookOpen size={13} />
                  Open Guide
                </button>
              </div>

              {/* Proxy Safeguard note */}
              <div className="flex items-start gap-3 text-xs text-gray-600 bg-brand-bg/70 border border-brand-line p-4">
                <Shield size={16} className="text-brand-accent shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Outbound requests through the server proxy allow public HTTP/HTTPS hosts only, block private or local network addresses, and apply rate limits automatically.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
