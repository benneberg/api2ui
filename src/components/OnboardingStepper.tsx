import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Cpu,
  Database,
  Target,
  Shield,
  Layers,
  ChevronLeft,
  ChevronRight,
  Check,
  X
} from 'lucide-react';
import { ONBOARDING_STEPS, type OnboardingStepItem } from '../data/aboutContent';
import { type ViewType } from '../types';
import { cn } from '../lib/utils';

interface OnboardingStepperProps {
  isOpen: boolean;
  onComplete: (navigateTo?: ViewType) => void;
  onSkip: () => void;
}

const STEP_ICONS: Record<OnboardingStepItem['iconKey'], React.ComponentType<{ size?: number; className?: string }>> = {
  cpu: Cpu,
  database: Database,
  target: Target,
  shield: Shield,
  layers: Layers
};

export const OnboardingStepper = ({ isOpen, onComplete, onSkip }: OnboardingStepperProps) => {
  const [stepIndex, setStepIndex] = React.useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      } else if (e.key === 'ArrowRight') {
        setStepIndex(prev => Math.min(prev + 1, ONBOARDING_STEPS.length - 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex(prev => Math.max(prev - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onSkip]);

  const currentStep = ONBOARDING_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;
  const progressPercent = ((stepIndex + 1) / ONBOARDING_STEPS.length) * 100;
  const Icon = STEP_ICONS[currentStep.iconKey];

  const handleNext = () => {
    if (isLast) {
      onComplete(currentStep.targetView);
    } else {
      setStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setStepIndex(prev => Math.max(prev - 1, 0));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-title"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 bg-brand-ink/75 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-white border-2 border-brand-ink shadow-[10px_10px_0_0_#121212] overflow-hidden"
          >
            {/* Progress Header */}
            <div className="px-6 sm:px-8 pt-6 pb-5 border-b border-brand-line bg-brand-bg/60">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div className="font-mono text-xs text-gray-600 tabular-nums">
                  Getting Started · Step {stepIndex + 1} of {ONBOARDING_STEPS.length}
                </div>
                <button
                  onClick={onSkip}
                  aria-label="Skip onboarding"
                  className="p-1.5 text-gray-500 hover:text-brand-ink transition-colors focus-visible:outline-2 focus-visible:outline-brand-accent"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Stepper Progress Indicators */}
              <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="Onboarding steps">
                {ONBOARDING_STEPS.map((step, idx) => {
                  const isCompleted = idx < stepIndex;
                  const isActive = idx === stepIndex;
                  return (
                    <button
                      key={step.id}
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStepIndex(idx)}
                      className="text-left group focus-visible:outline-2 focus-visible:outline-brand-accent"
                    >
                      <div
                        className={cn(
                          "h-1.5 w-full mb-2 transition-colors",
                          isActive
                            ? "bg-brand-accent"
                            : isCompleted
                              ? "bg-brand-ink"
                              : "bg-brand-line group-hover:bg-gray-400"
                        )}
                      />
                      <span
                        className={cn(
                          "hidden sm:block font-mono text-[10px] truncate transition-colors tabular-nums",
                          isActive
                            ? "text-brand-accent font-semibold"
                            : isCompleted
                              ? "text-brand-ink"
                              : "text-gray-400"
                        )}
                      >
                        {step.stepNumber}. {step.id.charAt(0).toUpperCase() + step.id.slice(1)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="sr-only" aria-live="polite">
                Progress: {Math.round(progressPercent)}%
              </div>
            </div>

            {/* Active Step Body */}
            <div className="px-6 sm:px-8 py-8 sm:py-10 min-h-[260px] flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-5">
                    <div className="w-14 h-14 shrink-0 border-2 border-brand-ink bg-brand-bg flex items-center justify-center text-brand-accent shadow-[4px_4px_0_0_#121212]">
                      <Icon size={26} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs text-gray-500 mb-1 tabular-nums">
                        {currentStep.stepNumber} / {String(ONBOARDING_STEPS.length).padStart(2, '0')}
                      </p>
                      <h2
                        id="onboarding-title"
                        className="font-serif italic text-3xl sm:text-4xl text-brand-ink leading-tight [text-wrap:balance]"
                      >
                        {currentStep.title}
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-3 max-w-prose">
                    <p className="text-base text-brand-ink leading-relaxed">
                      {currentStep.description}
                    </p>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {currentStep.detail}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-brand-line border-dashed flex items-center justify-between gap-4 text-xs text-gray-500">
                    <span>Next action</span>
                    <span className="font-mono text-brand-ink font-medium">{currentStep.nextActionLabel}</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Navigation Controls */}
            <div className="px-6 sm:px-8 py-5 border-t-2 border-brand-ink bg-brand-bg/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={isFirst}
                  className="px-4 py-2.5 border-2 border-brand-ink bg-white text-brand-ink text-xs font-semibold flex items-center gap-1.5 hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                {!isLast && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="text-xs font-mono text-gray-500 hover:text-brand-ink underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Skip tour
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={cn(
                  "px-6 py-2.5 border-2 border-brand-ink text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-[4px_4px_0_0_#121212] hover:translate-y-0.5 hover:shadow-[2px_2px_0_0_#121212] whitespace-nowrap shrink-0",
                  isLast ? "bg-brand-accent hover:bg-brand-ink" : "bg-brand-ink hover:bg-brand-accent"
                )}
              >
                {isLast ? (
                  <>
                    <Check size={14} />
                    Get Started
                  </>
                ) : (
                  <>
                    Next
                    <ChevronRight size={14} />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
