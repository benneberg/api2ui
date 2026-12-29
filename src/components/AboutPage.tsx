import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Compass,
  HelpCircle,
  ChevronDown,
  ArrowRight,
  RotateCcw,
  Search
} from 'lucide-react';
import {
  OVERVIEW_CONTENT,
  MANUAL_SECTIONS,
  FAQ_CATEGORIES
} from '../data/aboutContent';
import { cn } from '../lib/utils';

export type AboutTab = 'overview' | 'manual' | 'faq';

interface AboutPageProps {
  initialTab?: AboutTab;
  onStartBuilding: () => void;
  onReplayOnboarding: () => void;
}

const TABS: { id: AboutTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'manual', label: 'Detailed Manual', icon: BookOpen },
  { id: 'faq', label: 'FAQ', icon: HelpCircle }
];

export const AboutPage = ({
  initialTab = 'overview',
  onStartBuilding,
  onReplayOnboarding
}: AboutPageProps) => {
  const [activeTab, setActiveTab] = useState<AboutTab>(initialTab);
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(() => new Set(['what-specs']));
  const [faqQuery, setFaqQuery] = useState('');

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const toggleFaq = (id: string) => {
    setOpenFaqIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredFaqCategories = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_CATEGORIES;
    return FAQ_CATEGORIES.map(category => ({
      ...category,
      items: category.items.filter(
        item =>
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          category.title.toLowerCase().includes(q)
      )
    })).filter(category => category.items.length > 0);
  }, [faqQuery]);

  return (
    <div className="bg-white border-2 border-brand-ink shadow-[8px_8px_0_0_#D1D1D1]">
      {/* Page Header & Tab Bar */}
      <div className="p-6 sm:p-8 border-b-2 border-brand-ink bg-brand-bg/50">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs text-gray-500 mb-2">Documentation & Guide</p>
            <h2 className="font-serif italic text-4xl text-brand-ink leading-tight">
              About API2UI Studio
            </h2>
          </div>
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="px-4 py-2 border-2 border-brand-ink bg-white text-brand-ink text-xs font-semibold flex items-center justify-center gap-2 hover:bg-brand-ink hover:text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RotateCcw size={13} />
            Replay Onboarding Tour
          </button>
        </div>

        <div
          role="tablist"
          aria-label="About sections"
          className="inline-flex flex-wrap gap-1 p-1 border-2 border-brand-ink bg-white"
        >
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "px-4 py-2 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0",
                  isActive
                    ? "bg-brand-ink text-white"
                    : "text-gray-600 hover:text-brand-ink hover:bg-brand-bg"
                )}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-10"
            >
              {/* What it is */}
              <section className="space-y-3 max-w-prose">
                <h3 className="font-serif italic text-2xl text-brand-ink">What it is</h3>
                <p className="text-base text-brand-ink leading-relaxed">
                  {OVERVIEW_CONTENT.tagline}
                </p>
              </section>

              {/* Problem */}
              <section className="pt-8 border-t border-brand-line space-y-3 max-w-prose">
                <h3 className="font-serif italic text-2xl text-brand-ink">
                  {OVERVIEW_CONTENT.problem.title}
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {OVERVIEW_CONTENT.problem.body}
                </p>
              </section>

              {/* How users interact */}
              <section className="pt-8 border-t border-brand-line space-y-5">
                <h3 className="font-serif italic text-2xl text-brand-ink">How it works</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {OVERVIEW_CONTENT.workflowSteps.map(item => (
                    <div
                      key={item.step}
                      className="p-4 border border-brand-line bg-brand-bg/40 flex flex-col gap-2"
                    >
                      <span className="font-mono text-xs text-brand-accent font-semibold tabular-nums">
                        {item.step}
                      </span>
                      <div className="font-semibold text-sm text-brand-ink">{item.label}</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Target users */}
              <section className="pt-8 border-t border-brand-line space-y-5">
                <h3 className="font-serif italic text-2xl text-brand-ink">Who it is built for</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {OVERVIEW_CONTENT.audience.map(group => (
                    <div key={group.role} className="space-y-2 pb-4 border-b border-brand-line md:border-b-0">
                      <div className="font-semibold text-sm text-brand-ink">{group.role}</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{group.summary}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Why it is valuable */}
              <section className="pt-8 border-t border-brand-line space-y-5">
                <h3 className="font-serif italic text-2xl text-brand-ink">Why it matters</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {OVERVIEW_CONTENT.valuePillars.map(pillar => (
                    <div key={pillar.title} className="p-5 border border-brand-line space-y-2">
                      <div className="font-semibold text-sm text-brand-ink">{pillar.title}</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{pillar.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              <div className="pt-8 border-t-2 border-brand-line border-dashed flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-gray-600">
                  Ready to try it with the preloaded Petstore v3 sandbox?
                </p>
                <button
                  type="button"
                  onClick={onStartBuilding}
                  className="px-6 py-3 bg-brand-ink text-white text-xs font-semibold flex items-center gap-2 hover:bg-brand-accent transition-colors shadow-[4px_4px_0_0_#D1D1D1] whitespace-nowrap shrink-0"
                >
                  Start with Ingest
                  <ArrowRight size={14} />
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === 'manual' && (
            <motion.div
              key="manual"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-10"
            >
              {/* Quick Navigation */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-5 border-b border-brand-line text-xs">
                <span className="font-mono text-gray-500">Jump to:</span>
                {MANUAL_SECTIONS.map(section => (
                  <a
                    key={section.id}
                    href={`#manual-${section.id}`}
                    className="font-medium text-brand-ink hover:text-brand-accent underline underline-offset-4 transition-colors tabular-nums"
                  >
                    {section.number}. {section.title}
                  </a>
                ))}
              </div>

              {/* Pipeline Schematic Diagram (Inline SVG) */}
              <figure className="border border-brand-line bg-brand-bg/50 p-5 overflow-x-auto">
                <svg
                  viewBox="0 0 760 116"
                  className="w-full min-w-[600px] h-auto"
                  role="img"
                  aria-label="Compiler pipeline diagram showing OpenAPI Spec to Capability Graph, combined with Natural Language Intent via AI Matcher to Planning IR, Deterministic Compiler, jdCard Artifact, and Live UI Preview"
                >
                  <defs>
                    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#121212" />
                    </marker>
                  </defs>
                  {/* Boxes */}
                  <rect x="8" y="20" width="118" height="72" fill="#FFFFFF" stroke="#121212" strokeWidth="1.5" />
                  <text x="67" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#121212" fontFamily="Inter, sans-serif">OpenAPI Spec</text>
                  <text x="67" y="67" textAnchor="middle" fontSize="9" fill="#6B7280" fontFamily="JetBrains Mono, monospace">JSON 3.0 / 3.1</text>

                  <line x1="126" y1="56" x2="156" y2="56" stroke="#121212" strokeWidth="1.5" markerEnd="url(#arrow)" />

                  <rect x="158" y="20" width="132" height="72" fill="#FFFFFF" stroke="#121212" strokeWidth="1.5" />
                  <text x="224" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#121212" fontFamily="Inter, sans-serif">Capability Graph</text>
                  <text x="224" y="67" textAnchor="middle" fontSize="9" fill="#6B7280" fontFamily="JetBrains Mono, monospace">Normalized + Repaired</text>

                  <line x1="290" y1="56" x2="320" y2="56" stroke="#121212" strokeWidth="1.5" markerEnd="url(#arrow)" />

                  <rect x="322" y="20" width="122" height="72" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
                  <text x="383" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8" fontFamily="Inter, sans-serif">Intent Matcher</text>
                  <text x="383" y="67" textAnchor="middle" fontSize="9" fill="#1E40AF" fontFamily="JetBrains Mono, monospace">Planning IR only</text>

                  <line x1="444" y1="56" x2="474" y2="56" stroke="#121212" strokeWidth="1.5" markerEnd="url(#arrow)" />

                  <rect x="476" y="20" width="122" height="72" fill="#FFFFFF" stroke="#121212" strokeWidth="1.5" />
                  <text x="537" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#121212" fontFamily="Inter, sans-serif">Compiler + DAG</text>
                  <text x="537" y="67" textAnchor="middle" fontSize="9" fill="#6B7280" fontFamily="JetBrains Mono, monospace">Schema Validated</text>

                  <line x1="598" y1="56" x2="628" y2="56" stroke="#121212" strokeWidth="1.5" markerEnd="url(#arrow)" />

                  <rect x="630" y="20" width="122" height="72" fill="#121212" stroke="#121212" strokeWidth="1.5" />
                  <text x="691" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" fontFamily="Inter, sans-serif">jdCard + UI</text>
                  <text x="691" y="67" textAnchor="middle" fontSize="9" fill="#D1D5DB" fontFamily="JetBrains Mono, monospace">Run · Test · Export</text>
                </svg>
                <figcaption className="mt-3 font-mono text-[11px] text-gray-500">
                  Deterministic compiler pipeline: LLMs only propose capability mappings and never execute HTTP requests directly.
                </figcaption>
              </figure>

              {/* Sections */}
              <div className="space-y-12">
                {MANUAL_SECTIONS.map(section => (
                  <section
                    key={section.id}
                    id={`manual-${section.id}`}
                    className="scroll-mt-24 pt-6 first:pt-0 border-t first:border-t-0 border-brand-line space-y-4"
                  >
                    <div className="space-y-1">
                      <span className="font-mono text-xs text-brand-accent font-semibold tabular-nums">
                        Section {section.number}
                      </span>
                      <h3 className="font-serif italic text-3xl text-brand-ink">
                        {section.title}
                      </h3>
                      <p className="text-sm text-gray-500">{section.summary}</p>
                    </div>

                    <div className="space-y-3 max-w-prose">
                      {section.paragraphs.map((text, idx) => (
                        <p key={idx} className="text-sm text-gray-800 leading-relaxed">
                          {text}
                        </p>
                      ))}
                    </div>

                    {section.bullets && (
                      <ul className="space-y-2.5 pl-5 list-disc marker:text-brand-accent max-w-prose">
                        {section.bullets.map((bullet, idx) => (
                          <li key={idx} className="text-sm text-gray-700 leading-relaxed">
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.codeExample && (
                      <div className="border-2 border-brand-ink bg-[#121212] text-gray-100 overflow-hidden max-w-2xl">
                        <div className="px-4 py-2 border-b border-white/15 font-mono text-[11px] text-gray-400">
                          {section.codeExample.label}
                        </div>
                        <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto">
                          {section.codeExample.content}
                        </pre>
                      </div>
                    )}

                    {section.tip && (
                      <div className="p-4 bg-brand-bg border border-brand-line text-xs text-gray-700 max-w-prose leading-relaxed">
                        <strong className="text-brand-ink">Tip:</strong> {section.tip}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'faq' && (
            <motion.div
              key="faq"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              {/* Search Filter */}
              <div className="relative max-w-md">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Search questions or topics..."
                  aria-label="Search frequently asked questions"
                  className="w-full pl-10 pr-4 py-2.5 bg-brand-bg/50 border-2 border-brand-line focus:border-brand-ink focus:bg-white focus:outline-none text-sm transition-colors"
                />
              </div>

              {filteredFaqCategories.length === 0 ? (
                <div className="py-12 border-2 border-dashed border-brand-line text-center text-sm text-gray-500">
                  No FAQ entries matched “{faqQuery}”. Try another keyword.
                </div>
              ) : (
                <div className="space-y-8">
                  {filteredFaqCategories.map(category => (
                    <section key={category.id} className="space-y-3">
                      <h3 className="font-mono text-xs font-semibold text-gray-500">
                        {category.title}
                      </h3>
                      <div className="border border-brand-line divide-y divide-brand-line">
                        {category.items.map(item => {
                          const isOpen = openFaqIds.has(item.id);
                          return (
                            <div key={item.id} className="bg-white">
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => toggleFaq(item.id)}
                                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-brand-bg/50 transition-colors focus-visible:outline-2 focus-visible:outline-brand-accent"
                              >
                                <span className="font-semibold text-sm text-brand-ink">
                                  {item.question}
                                </span>
                                <ChevronDown
                                  size={16}
                                  className={cn(
                                    "shrink-0 text-gray-500 transition-transform duration-200",
                                    isOpen && "rotate-180 text-brand-accent"
                                  )}
                                />
                              </button>
                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    key="content"
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                    className="px-5 pb-5 pt-1 text-sm text-gray-700 leading-relaxed max-w-prose"
                                  >
                                    {item.answer}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
