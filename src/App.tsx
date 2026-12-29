/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, 
  Target, 
  Settings2, 
  Play, 
  Eye, 
  Shield, 
  ShieldAlert, 
  ArrowRight,
  RefreshCw,
  Search,
  Code2,
  Table as TableIcon,
  ChevronRight,
  Info,
  Download,
  CheckCircle,
  FileJson,
  Undo2,
  Redo2,
  AlertCircle,
  Library,
  Plus,
  Trash2,
  X,
  ExternalLink,
  Save,
  Activity,
  Cpu,
  Globe,
  Zap,
  Layout,
  Edit3,
  Layers,
  Clock
} from 'lucide-react';
import { openApiService } from './services/openapiService';
import { inferenceService } from './services/geminiService';
import { compilerService } from './services/compilerService';
import { projectService } from './services/projectService';
import { exportService } from './services/exportService';
import { validateWorkflowApplet } from './services/validationService';
import { 
  type Capability, 
  type JDCard, 
  type IntentMap,
  type ViewType, 
  type Project, 
  type AIProvider,
  type ExecutionNode
} from './types';
import { cn } from './lib/utils';
import { Toasts, type Toast } from './components/Toasts';
import { useHistory } from './hooks/useHistory';
import { UIEngine, SchemaForm } from './components/UIEngine';
import { FlowVisualizer } from './components/FlowVisualizer';
import { TestStage } from './components/TestStage';
import { mockDataService } from './services/mockDataService';
import { executionService } from './services/executionService';
import { type InferenceResult } from './services/geminiService';
import { runHistoryService, type RunHistoryEntry } from './services/runHistoryService';
import { RunHistory } from './components/RunHistory';
import { testRunnerService } from './services/testRunnerService';
import { VersionHistory } from './components/VersionHistory';
import { Nav } from './components/Nav';
import { OnboardingStepper } from './components/OnboardingStepper';
import { SettingsModal } from './components/SettingsModal';
import { AboutPage, type AboutTab } from './components/AboutPage';
import { ONBOARDING_STORAGE_KEY } from './data/aboutContent';

const INTENT_TEMPLATES = [
  { label: 'Resource Discovery', value: "Find all 'available' items and list their core attributes." },
  { label: 'Status Audit', value: "Execute a health sweep across all endpoints and report non-200 statuses." },
  { label: 'Data Aggregate', value: "Fetch all entities, group them by category, and calculate summary statistics." },
  { label: 'Security Audit', value: "Identify all endpoints that mark sensitive fields as required." },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewType>('spec');
  const [specUrl, setSpecUrl] = useState('https://petstore3.swagger.io/api/v3/openapi.json');
  const [capabilities, setCapabilities] = useState<Capability[]>([]);
  const [isIngesting, setIsIngesting] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [aiResult, setAiResult] = useState<InferenceResult | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  
  // Project Management
  const [projectName, setProjectName] = useState('Untitled Project');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isRealExecution, setIsRealExecution] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryDomain, setLibraryDomain] = useState<string | null>(null);
  const [versionHistory, setVersionHistory] = useState<JDCard[]>([]);
  const [acceptanceTests, setAcceptanceTests] = useState<string[]>([]);
  const [testValidationResults, setTestValidationResults] = useState<any[]>([]);
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED'>>({});
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
    } catch {
      return true;
    }
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
    } catch {
      return false;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<AboutTab>('overview');
  
  // History controlled jdCard
  const { 
    current: jdCard, 
    push: pushToHistory, 
    undo, 
    redo, 
    canUndo, 
    canRedo,
    history,
    index
  } = useHistory<JDCard | null>(null);

  useEffect(() => {
    setProjects(projectService.getAllProjects());
  }, []);

  const handleCompleteOnboarding = (navigateTo?: ViewType) => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors in restricted environments
    }
    setOnboardingCompleted(true);
    setShowOnboarding(false);
    if (navigateTo) {
      setActiveView(navigateTo);
    }
  };

  const handleResetOnboarding = () => {
    try {
      localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setOnboardingCompleted(false);
    setSettingsOpen(false);
    setShowOnboarding(true);
  };

  const openAboutTab = (tab: AboutTab) => {
    setAboutTab(tab);
    setActiveView('about');
  };

  const handleNewProject = () => {
    setProjectName('Untitled Project');
    setJobDescription('');
    setAiResult(null);
    setCapabilities([]);
    setAcceptanceTests([]);
    setVersionHistory([]);
    setNodeInputs({});
    setExecutionResult({});
    setExecutionLogs([]);
    setTestValidationResults([]);
    setNodeStatuses({});
    setRepairReport(null);
    setSpecValidationErrors([]);
    setError(null);
    pushToHistory(null);
    setActiveView('spec');
    addToast("New Project Workspace Initialized", "info");
  };

  const handleSaveProject = () => {
    const clonedCard = jdCard ? (JSON.parse(JSON.stringify(jdCard)) as JDCard) : null;
    const saved = projectService.saveProject(projectName, clonedCard);
    setProjects(projectService.getAllProjects());
    setVersionHistory(saved.versionHistory || []);
    if (saved.jdCard && jdCard && saved.jdCard.version !== jdCard.version) {
      pushToHistory(saved.jdCard);
    }
    addToast(`Project "${projectName}" Persisted [v${saved.jdCard?.version || '1.0.0'}]`, "success");
  };

  const loadProject = (p: Project) => {
    setProjectName(p.name);
    setVersionHistory(p.versionHistory || []);
    if (p.jdCard) {
      setAiResult({
        goal: p.jdCard.contracts.inboundIntent,
        steps: [] // We don't restore full intent map from compiled card easily
      } as any);
      setAcceptanceTests(p.jdCard.contracts.acceptanceTests || []);
      pushToHistory(p.jdCard);
    }
    setLibraryOpen(false);
    setActiveView('preview');
    addToast(`Loaded ${p.name}`, "info");
  };

  const [toasts, setToasts] = useState<Toast[]>([]);
  const addToast = useCallback((message: string, type: Toast['type'] = 'info', details?: string[]) => {
    const id = Math.random().toString(36).substring(7);
    setToasts(prev => [...prev, { id, message, type, details }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const [writeEnabled, setWriteEnabled] = useState(false);
  const [showWriteConfirm, setShowWriteConfirm] = useState(false);
  const [specValidationErrors, setSpecValidationErrors] = useState<string[]>([]);
  const [repairReport, setRepairReport] = useState<any>(null);
  const [autoFixEnabled, setAutoFixEnabled] = useState(true);
  const [nodeInputs, setNodeInputs] = useState<Record<string, any>>({});
  const [configuringNode, setConfiguringNode] = useState<string | null>(null);
  const [executionResult, setExecutionResult] = useState<Record<string, any>>({});
  const [executionLogs, setExecutionLogs] = useState<string[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedRows, setSelectedRows] = useState<Record<string, any[]>>({});
  const [llmModel, setLlmModel] = useState('gemini-3.5-flash');
  const [aiProvider, setAiProvider] = useState<AIProvider>('gemini');
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [customApiKey, setCustomApiKey] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleIngest = async () => {
    setIsIngesting(true);
    setError(null);
    setSpecValidationErrors([]);
    setRepairReport(null);
    try {
      const { capabilities: caps, validationErrors, repairReport: report } = await openApiService.fetchAndNormalize(specUrl, autoFixEnabled);
      setCapabilities(caps);
      setRepairReport(report);
      
      if (validationErrors && validationErrors.length > 0) {
        setSpecValidationErrors(validationErrors);
      }

      if (report.issues.length > 0) {
        addToast(`Repair Report Generated: ${report.issues.length} issues identified`, "info");
      } else {
        addToast("Capability Graph Synchronized", "success");
        setActiveView('intent');
      }
    } catch (err) {
      setError("Failed to ingest spec. Check the URL or CORS settings.");
      addToast("Spec Ingestion Failed", "error");
    } finally {
      setIsIngesting(false);
    }
  };

  const toggleWriteMode = () => {
    if (!writeEnabled) {
      setShowWriteConfirm(true);
    } else {
      setWriteEnabled(false);
    }
  };

  const confirmWriteMode = () => {
    setWriteEnabled(true);
    setShowWriteConfirm(false);
  };

  useEffect(() => {
    const fetchModels = async () => {
      setIsLoadingModels(true);
      try {
        const models = await inferenceService.fetchModels(aiProvider);
        setAvailableModels(models);
        if (models.length > 0) {
          // Keep current model if it exists in new list, else pick first
          if (!models.find(m => m.id === llmModel)) {
            setLlmModel(models[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch models", err);
      } finally {
        setIsLoadingModels(false);
      }
    };
    fetchModels();
  }, [aiProvider]);

  const handleExtractIntent = async () => {
    if (!jobDescription) return;
    setIsExtracting(true);
    setError(null);
    try {
      const result = await inferenceService.extractIntent(jobDescription, capabilities, aiProvider, llmModel, customApiKey);
      setAiResult(result);
      addToast("Intent Pipeline Compiled", "success");
      setActiveView('plan');
    } catch (err: any) {
      setError(err.message || "Failed to extract intent.");
      addToast("AI Generation Failed", "error");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCompile = () => {
    if (!aiResult) return;
    const mergedIntent: IntentMap = {
      ...aiResult,
      steps: (aiResult.steps || []).map(step => ({
        ...step,
        inferredParams: {
          ...(step.inferredParams || {}),
          ...(nodeInputs[step.capabilityId] || {})
        }
      }))
    };
    const compiled = compilerService.compile(mergedIntent, capabilities, writeEnabled);
    
    // Add version and acceptanceTests
    compiled.version = jdCard?.version || '1.0.0';
    compiled.contracts.acceptanceTests = acceptanceTests;

    // Validate artifact
    const { valid, errors } = validateWorkflowApplet(compiled as any);
    if (!valid) {
      console.error("Workflow Validation Errors:", errors);
      const errorDetails = errors?.map(e => `${e.instancePath || 'root'} ${e.message}`);
      addToast("Schema Validation Failed", "error", errorDetails);
      return;
    }

    pushToHistory(compiled);
    addToast("jdCard Artifact Compiled", "success");
    setActiveView('test');
  };

  const runExecution = async () => {
    if (!jdCard) return;
    setIsExecuting(true);
    setExecutionLogs([`[${new Date().toLocaleTimeString()}] INITIATING_GRAPH_TRAVERSAL`]);
    setExecutionResult({});
    setSelectedRows({});
    setTestValidationResults([]);
    
    const initialStatuses: Record<string, 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED'> = {};
    Object.keys(jdCard.executionGraph.nodes).forEach(nodeId => {
      initialStatuses[nodeId] = 'PENDING';
    });
    setNodeStatuses(initialStatuses);
    
    try {
      const results = await executionService.runGraph(
        jdCard, 
        writeEnabled, 
        (stepId, data) => {
          setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] NODE_RESOLVED: ${stepId}`]);
          setExecutionResult(prev => ({ ...prev, [stepId]: { data } }));
          setNodeStatuses(prev => ({ ...prev, [stepId]: 'SUCCESS' }));
        },
        (stepId) => {
          setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] NODE_STARTED: ${stepId}`]);
          setNodeStatuses(prev => ({ ...prev, [stepId]: 'RUNNING' }));
        },
        (stepId, err) => {
          setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ❌ NODE_FAILED: ${stepId} - ${err.message}`]);
          setNodeStatuses(prev => ({ ...prev, [stepId]: 'FAILED' }));
        }
      );
      setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ✅ GRAPH_TRAVERSAL_COMPLETE`]);
      
      // Run Acceptance Tests
      if (acceptanceTests.length > 0) {
        setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] 🧪 RUNNING_ACCEPTANCE_TESTS...`]);
        const testResults = testRunnerService.runTests(acceptanceTests, results);
        setTestValidationResults(testResults);
        
        const passedCount = testResults.filter(r => r.passed).length;
        if (passedCount === testResults.length) {
          setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ✨ ALL_TESTS_PASSED (${passedCount}/${testResults.length})`]);
        } else {
          setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ⚠️ TEST_SUITE_FAILURES: ${testResults.length - passedCount} FAILED`]);
        }
      }

      // Save to Run History
      runHistoryService.saveRun({
        intent: jdCard.contracts.inboundIntent,
        jdCard,
        executionResults: results,
        projectName
      });
      
      setActiveView('preview');
      addToast("Execution Traversal Complete // History Logged", "success");
    } catch (err: any) {
      setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ❌ FATAL_FAULT: ${err.message}`]);
      addToast("Execution Fault Detected", "error");
    } finally {
      setIsExecuting(false);
    }
  };

  const handleRestoreHistory = (entry: RunHistoryEntry) => {
    setProjectName(entry.projectName);
    pushToHistory(entry.jdCard);
    setExecutionResult(entry.executionResults);
    setActiveView('preview');
    addToast("Restored Execution Metadata from History", "info");
  };

  const handleRevert = (index: number) => {
    const project = projects.find(p => p.name === projectName);
    if (!project) return;

    const updated = projectService.revertToVersion(project.id, index);
    if (updated) {
      setProjects(projectService.getAllProjects());
      setVersionHistory(updated.versionHistory || []);
      if (updated.jdCard) {
        pushToHistory(updated.jdCard);
        setAcceptanceTests(updated.jdCard.contracts.acceptanceTests || []);
      }
      addToast(`Reverted to version v${updated.jdCard?.version}`, "success");
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-ink font-sans selection:bg-brand-accent selection:text-white overflow-x-hidden">
      {/* Header */}
      <header className="border-b-2 border-brand-ink bg-white sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setLibraryOpen(true)}
              className="p-2.5 border-2 border-brand-ink bg-gray-50 hover:bg-brand-ink hover:text-white transition-all shadow-[4px_4px_0_0_#121212]"
            >
              <Library size={20} />
            </button>
            <div className="w-12 h-12 border-2 border-brand-ink flex items-center justify-center bg-brand-ink text-white shadow-[4px_4px_0_0_#D1D1D1] rounded-lg">
              <Cpu size={26} />
            </div>
            <div className="hidden sm:block">
              <input 
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="text-2xl font-serif italic tracking-tighter text-brand-ink focus:outline-none bg-transparent w-full md:w-auto"
              />
              <div className="flex items-center gap-2">
                <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", jdCard ? "bg-green-500" : "bg-orange-400")} />
                <span className="mono-label text-[9px]">ENGINE_STATUS: {jdCard ? 'ARTIFACT_COMPILED' : 'DRAFT_SPEC'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Open workspace settings"
              title="Settings & Onboarding"
              className="p-2 border-2 border-brand-ink bg-white hover:bg-brand-ink hover:text-white transition-all shadow-[2px_2px_0_0_#121212]"
            >
              <Settings2 size={16} />
            </button>
            <button 
              onClick={handleSaveProject}
              className="px-3 py-2 border-2 border-brand-ink bg-white font-mono text-[10px] font-bold tracking-widest uppercase transition-all shadow-[2px_2px_0_0_#121212] flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Save size={14} />
              Save
            </button>
            <div className="hidden md:flex items-center border-2 border-brand-ink bg-gray-50 h-10 shadow-[4px_4px_0_0_#D1D1D1]">
              <button 
                onClick={undo}
                disabled={!canUndo}
                className="px-3 border-r border-brand-ink hover:bg-brand-accent hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit transition-colors"
                title="Undo (Prev State)"
              >
                <Undo2 size={16} />
              </button>
              <button 
                onClick={redo}
                disabled={!canRedo}
                className="px-3 hover:bg-brand-accent hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit transition-colors"
                title="Redo (Next State)"
              >
                <Redo2 size={16} />
              </button>
            </div>

            <button 
              onClick={toggleWriteMode}
              className={cn(
                "px-4 py-2 border-2 border-brand-ink font-mono text-[11px] font-bold tracking-widest uppercase transition-all shadow-[4px_4px_0_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#121212]",
                writeEnabled ? "bg-red-500 text-white" : "bg-white text-brand-ink"
              )}
            >
              {writeEnabled ? 'MUTATION_WRITE_ENABLED' : 'MODE_READ_ONLY'}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Library */}
      <AnimatePresence>
        {libraryOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLibraryOpen(false)}
              className="fixed inset-0 bg-brand-ink/60 backdrop-blur-sm z-[60]"
            />
            <motion.aside 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-full max-w-sm bg-white border-r-4 border-brand-ink z-[70] p-8 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-12">
                <h2 className="font-serif italic text-3xl">Library</h2>
                <button onClick={() => setLibraryOpen(false)} className="p-2 hover:bg-gray-100"><X size={24} /></button>
              </div>

              <button 
                onClick={handleNewProject}
                className="w-full border-2 border-brand-ink py-4 font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-brand-accent hover:text-white transition-all shadow-[4px_4px_0_0_#121212]"
              >
                <Plus size={18} />
                New Project
              </button>

              <div className="mt-8 space-y-4 mb-6">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search artifacts..."
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-brand-ink font-mono text-[11px] focus:outline-none focus:bg-white transition-colors"
                  />
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setLibraryDomain(null)}
                    className={cn(
                      "px-2 py-1 text-[9px] font-mono border transition-all",
                      libraryDomain === null ? "bg-brand-ink text-white border-brand-ink" : "bg-white text-gray-400 border-gray-200 hover:border-gray-400"
                    )}
                  >
                    ALL_DOMAINS
                  </button>
                  {Array.from(new Set(projects.map(p => p.jdCard?.metadata.targetDomain).filter(Boolean))).map(domain => (
                    <button
                      key={domain as string}
                      onClick={() => setLibraryDomain(domain as string)}
                      className={cn(
                        "px-2 py-1 text-[9px] font-mono border transition-all",
                        libraryDomain === domain ? "bg-brand-accent text-white border-brand-accent" : "bg-white text-gray-400 border-gray-200 hover:border-gray-400"
                      )}
                    >
                      {(domain as string).toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 no-scrollbar">
                <div className="flex items-center justify-between">
                  <span className="mono-label">Local Snapshots</span>
                  <span className="text-[9px] font-mono text-gray-400">COUNT: {projects.length}</span>
                </div>
                {projects
                  .filter(p => {
                    const matchesSearch = p.name.toLowerCase().includes(librarySearch.toLowerCase()) || 
                      p.jdCard?.contracts.inboundIntent.toLowerCase().includes(librarySearch.toLowerCase());
                    const matchesDomain = libraryDomain ? p.jdCard?.metadata.targetDomain === libraryDomain : true;
                    return matchesSearch && matchesDomain;
                  })
                  .map(p => (
                  <div key={p.id} className="group relative border-2 border-brand-line p-4 hover:border-brand-ink transition-all cursor-pointer bg-white" onClick={() => loadProject(p)}>
                    <div className="w-full text-left">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold uppercase tracking-tight text-sm truncate pr-6">{p.name}</h4>
                        {p.jdCard?.metadata.targetDomain && (
                          <Globe size={12} className="text-brand-accent opacity-40" />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="mono-label text-[9px]">{new Date(p.updatedAt).toLocaleDateString()}</span>
                        <span className="w-1 h-1 bg-gray-300 rounded-full" />
                        <span className="mono-label text-[9px]">{p.jdCard ? Object.keys(p.jdCard.executionGraph.nodes).length : 0} nodes</span>
                        {p.jdCard?.metadata.targetDomain && (
                          <>
                            <span className="w-1 h-1 bg-gray-300 rounded-full" />
                            <span className="mono-label text-[9px] text-brand-accent">{p.jdCard.metadata.targetDomain}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        projectService.deleteProject(p.id);
                        setProjects(projectService.getAllProjects());
                      }}
                      className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {projects.length === 0 && (
                  <div className="py-20 text-center border-2 border-dashed border-gray-100 italic font-serif text-gray-300 text-sm">
                    No artifacts persisted in local storage.
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Navigation Stepper */}
        <Nav activeView={activeView} setActiveView={setActiveView} />

        {/* Global Error Banner */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white border-2 border-red-500 p-6 mb-8 text-sm flex items-start gap-4 shadow-[4px_4px_0_0_#ef4444]"
            >
              <ShieldAlert className="text-red-500 flex-shrink-0" size={24} />
              <div>
                <div className="font-bold uppercase tracking-widest text-red-500 mb-1">Critical Fault</div>
                <p className="font-mono">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="ml-auto mono-label hover:underline">Dismiss</button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-12 gap-8">
          {/* Main Stage */}
          <div className={cn("col-span-12 space-y-8", activeView !== 'about' && "lg:col-span-8")}>
            <AnimatePresence mode="wait">
              {activeView === 'spec' && (
                <motion.div
                  key="spec"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]"
                >
                  <div className="mb-8">
                    <h2 className="font-serif italic text-4xl mb-4">Capability Discovery</h2>
                    <p className="text-gray-500 font-mono text-xs uppercase tracking-tight">Stage 01 // Normalize & Map OpenAPI Surface</p>
                  </div>

                  <div className="space-y-6">
                    {specValidationErrors.length > 0 && (
                      <div className="border-2 border-amber-500 p-4 bg-amber-50">
                        <div className="flex items-center gap-2 text-amber-700 font-bold uppercase text-[10px] mb-2">
                          <Settings2 size={12} />
                          Spec Validation Warnings
                        </div>
                        <ul className="space-y-1">
                          {specValidationErrors.map((err, i) => (
                            <li key={i} className="font-mono text-[10px] text-amber-600 flex items-start gap-2">
                              <span>→</span>
                              <span>{err}</span>
                            </li>
                          ))}
                        </ul>
                        <button 
                          onClick={() => setActiveView('intent')}
                          className="mt-4 px-4 py-1.5 bg-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider hover:bg-amber-300 transition-all border border-amber-400"
                        >
                          Ignore & Continue
                        </button>
                      </div>
                    )}

                    <div className="technical-grid">
                      <div className="p-4 bg-gray-50 flex items-center gap-3 border-b border-brand-line">
                        <Database size={16} />
                        <span className="mono-label">Schema Source Endpoint</span>
                      </div>
                      <input 
                        type="url" 
                        value={specUrl}
                        onChange={(e) => setSpecUrl(e.target.value)}
                        className="w-full p-4 bg-white font-mono text-sm focus:outline-none placeholder:text-gray-300"
                        placeholder="SOURCE_URL"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        id="autofix" 
                        checked={autoFixEnabled} 
                        onChange={(e) => setAutoFixEnabled(e.target.checked)}
                        className="accent-brand-accent"
                      />
                      <label htmlFor="autofix" className="mono-label cursor-pointer select-none">Enable Heuristic Auto-Fix Engine</label>
                    </div>
                    
                    <button 
                      onClick={handleIngest}
                      disabled={isIngesting}
                      className="w-full bg-brand-ink text-white font-bold py-6 uppercase tracking-[0.2em] hover:bg-brand-accent transition-all active:translate-y-1"
                    >
                      {isIngesting ? <RefreshCw className="animate-spin mx-auto" /> : "Build Capability Graph"}
                    </button>

                    {repairReport && (
                      <div className="mt-8 border-2 border-brand-ink p-6 bg-gray-50 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex items-center justify-between border-b border-brand-line pb-4">
                          <div className="flex items-center gap-2 text-brand-ink font-bold uppercase text-xs">
                            <RefreshCw size={14} className={cn(autoFixEnabled && "text-brand-accent animate-[spin_3s_linear_infinite]")} />
                            Ingestion Repair Report
                          </div>
                          <div className="mono-label text-[9px] bg-white border px-2 py-0.5">
                            FOUND: {repairReport.issues.length} // REPAIRED: {repairReport.fixedIssues}
                          </div>
                        </div>
                        
                        {repairReport.issues.length > 0 ? (
                          <div className="max-h-[300px] overflow-y-auto space-y-3 no-scrollbar">
                            {repairReport.issues.map((issue: any, i: number) => (
                              <div key={i} className="bg-white border border-brand-line p-3 text-[10px] shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <span className={cn(
                                    "px-1.5 py-0.5 rounded-sm font-bold uppercase text-[8px]",
                                    issue.severity === 'HIGH' ? "bg-red-100 text-red-700" :
                                    issue.severity === 'MEDIUM' ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                                  )}>
                                    {issue.severity}_{issue.type}
                                  </span>
                                  <span className="text-gray-400 font-mono text-[8px] italic truncate ml-4">@{issue.location}</span>
                                </div>
                                <p className="text-gray-700 mb-2 leading-relaxed">{issue.message}</p>
                                {issue.heuristic && (
                                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-dashed border-gray-100">
                                    <Zap size={10} className="text-brand-accent" />
                                    <span className="font-mono text-gray-400 uppercase text-[8px]">Heuristic: {issue.heuristic}</span>
                                    <div className="ml-auto flex items-center gap-1 font-mono text-brand-accent text-[8px]">
                                      <ChevronRight size={10} />
                                      <span className="font-bold">Suggestion: {typeof issue.suggestion === 'object' ? 'JSON_BODY' : issue.suggestion}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="py-8 text-center bg-white border border-brand-line border-dashed">
                            <CheckCircle size={24} className="mx-auto text-green-500 mb-2" />
                            <p className="font-mono text-[10px] text-gray-400 uppercase">Spec Integrity Verified // No issues detected</p>
                          </div>
                        )}
                        
                        <button 
                          onClick={() => setActiveView('intent')}
                          className="w-full bg-brand-ink text-white font-bold py-3 uppercase tracking-widest text-[10px] hover:bg-brand-accent transition-all shadow-[4px_4px_0_0_#D1D1D1]"
                        >
                          Acknowledge & Proceed
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeView === 'intent' && (
                <motion.div
                  key="intent"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]"
                >
                  <div className="mb-8">
                    <h2 className="font-serif italic text-4xl mb-4">Intent Definition</h2>
                    <p className="text-gray-500 font-mono text-xs uppercase tracking-tight">Stage 02 // Semantic Intent Analysis</p>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <span className="mono-label">Intention Blueprints</span>
                      <div className="flex flex-wrap gap-2">
                        {INTENT_TEMPLATES.map((tmpl, i) => (
                          <button
                            key={i}
                            onClick={() => setJobDescription(tmpl.value)}
                            className="px-3 py-1.5 border border-brand-line font-mono text-[10px] uppercase hover:bg-brand-accent hover:border-brand-accent hover:text-white transition-all bg-gray-50/50"
                          >
                            {tmpl.label}
                          </button>
                        ))}
                      </div>
                    </div>                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="technical-grid">
                        <div className="p-3 bg-gray-50 flex items-center justify-between border-b border-brand-line">
                          <div className="flex items-center gap-2">
                            <Cpu size={14} />
                            <span className="mono-label">AI Engine Provider</span>
                          </div>
                        </div>
                        <div className="flex p-1 bg-white">
                          {(['gemini', 'openrouter', 'groq'] as AIProvider[]).map(p => (
                            <button
                              key={p}
                              onClick={() => setAiProvider(p)}
                              className={cn(
                                "flex-1 py-2 font-mono text-[10px] uppercase tracking-tighter transition-all",
                                aiProvider === p ? "bg-brand-ink text-white font-bold" : "text-gray-400 hover:text-brand-ink hover:bg-gray-100"
                              )}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="technical-grid">
                        <div className="p-3 bg-gray-50 flex items-center gap-2 border-b border-brand-line">
                          <Zap size={14} />
                          <span className="mono-label">Preferred Model</span>
                        </div>
                        <div className="relative">
                          <select 
                            value={llmModel}
                            onChange={(e) => setLlmModel(e.target.value)}
                            disabled={isLoadingModels}
                            className="w-full p-3 font-mono text-xs focus:outline-none bg-white appearance-none cursor-pointer"
                          >
                            {availableModels.map(m => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                          {isLoadingModels && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                              <RefreshCw size={12} className="animate-spin text-brand-accent" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="technical-grid">
                      <div className="p-3 bg-gray-50 flex items-center gap-2 border-b border-brand-line">
                        <Shield size={14} />
                        <span className="mono-label">{aiProvider.toUpperCase()}_API_KEY (PERSISTED_SECURELY)</span>
                      </div>
                      <input 
                        type="password"
                        value={customApiKey}
                        onChange={(e) => setCustomApiKey(e.target.value)}
                        placeholder={`INPUT_${aiProvider.toUpperCase()}_AUTHORIZATION_TOKEN`}
                        className="w-full p-3 font-mono text-xs focus:outline-none bg-white"
                      />
                    </div>

                    <div className="technical-grid">
                      <div className="p-4 bg-gray-50 flex items-center gap-3 border-b border-brand-line">
                        <Target size={16} />
                        <span className="mono-label">Natural Language Request</span>
                      </div>
                      <textarea 
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        className="w-full p-6 bg-white font-mono text-sm focus:outline-none min-h-[160px] leading-relaxed"
                        placeholder="INPUT_INTENT_DESCRIPTION"
                      />
                    </div>
                    
                    <button 
                      onClick={handleExtractIntent}
                      disabled={isExtracting || capabilities.length === 0}
                      className="w-full bg-brand-ink text-white font-bold py-6 uppercase tracking-[0.2em] hover:bg-brand-accent transition-all active:translate-y-1"
                    >
                      {isExtracting ? <RefreshCw className="animate-spin mx-auto" /> : "Extract & Rank"}
                    </button>
                  </div>
                </motion.div>
              )}

              {activeView === 'plan' && (
                <motion.div
                  key="plan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]"
                >
                  <div className="mb-8">
                    <h2 className="font-serif italic text-4xl mb-4">Compiler Verification</h2>
                    <p className="text-gray-500 font-mono text-xs uppercase tracking-tight">Stage 03 // Deterministic Graph Assembly</p>
                  </div>

                  <div className="space-y-6">
                    {(!aiResult?.steps || aiResult.steps.length === 0) && (
                      <div className="py-12 px-6 text-center border-2 border-dashed border-brand-line space-y-3">
                        <p className="font-serif italic text-xl text-gray-500">No compiled steps yet</p>
                        <p className="text-xs font-mono text-gray-400">
                          Ingest an OpenAPI spec and run Extract &amp; Rank on the Intent stage first.
                        </p>
                        <button
                          onClick={() => setActiveView('intent')}
                          className="px-5 py-2.5 border-2 border-brand-ink bg-white font-mono text-[10px] font-bold uppercase hover:bg-brand-ink hover:text-white transition-colors"
                        >
                          Go to Intent Stage
                        </button>
                      </div>
                    )}
                    {aiResult?.steps?.map((step, idx) => {
                      const capId = step.capabilityId;
                      const capability = capabilities.find(c => c.id === capId);
                      const hasProperties = capability?.inputSchema?.properties && Object.keys(capability.inputSchema.properties).length > 0;
                      const hasPathParams = capability?.path.includes('{');
                      const isParameterized = capability && (hasProperties || hasPathParams);
                      const isConfiguring = configuringNode === capId;
                      
                      return (
                        <div key={idx} className="space-y-4">
                          <div className={cn(
                            "flex items-center border-2 border-brand-ink transition-all",
                            isConfiguring ? "bg-gray-50 shadow-[4px_4px_0_0_#121212]" : "hover:bg-gray-50 border-brand-line"
                          )}>
                            <div className="w-12 h-12 bg-gray-50 flex items-center justify-center font-mono text-xs border-r-2 border-brand-ink font-bold">
                              {idx + 1}
                            </div>
                            <div className="flex-1 px-4 py-3">
                              <code className="text-xs font-bold text-brand-accent block truncate">{capId}</code>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="mono-label text-[9px]">
                                  STATE: {nodeInputs[capId] ? 'BINDING_RESOLVED' : (isParameterized ? 'AWAITING_AUTHORIZATION_PARAMS' : 'UNBOUND_NODE')}
                                </span>
                                {isParameterized && !nodeInputs[capId] && <Zap size={10} className="text-brand-accent animate-pulse" />}
                                {nodeInputs[capId] && <CheckCircle size={10} className="text-green-500" />}
                              </div>
                            </div>
                            
                            {isParameterized ? (
                              <button 
                                onClick={() => setConfiguringNode(isConfiguring ? null : capId)}
                                className={cn(
                                  "px-6 h-12 border-l-2 border-brand-ink font-mono text-[10px] font-bold uppercase transition-all flex items-center gap-2",
                                  isConfiguring ? "bg-brand-ink text-white" : "hover:bg-brand-accent hover:text-white"
                                )}
                              >
                                <Edit3 size={14} />
                                {isConfiguring ? 'CANCEL' : 'CONFIGURE'}
                              </button>
                            ) : (
                              <div className="px-6 h-12 border-l border-brand-line flex items-center bg-gray-50">
                                <Activity size={14} className="text-gray-300" />
                              </div>
                            )}
                          </div>

                          <AnimatePresence>
                            {isConfiguring && capability && (
                              <motion.div 
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden border-x-2 border-b-2 border-brand-ink"
                              >
                                <div className="p-8 bg-white space-y-6">
                                  <div className="flex items-center gap-3 border-b-2 border-brand-ink pb-4 mb-2">
                                    <div className="w-8 h-8 bg-brand-ink text-white flex items-center justify-center font-mono text-xs">
                                      CFG
                                    </div>
                                    <h3 className="font-serif italic text-xl">Parameter Mapping</h3>
                                  </div>
                                  <SchemaForm 
                                    title={`Parameters: ${capability.summary}`}
                                    schema={capability.inputSchema || { type: 'object', properties: {} }}
                                    onSubmit={(data) => {
                                      setNodeInputs(prev => ({ ...prev, [capId]: data }));
                                      setConfiguringNode(null);
                                      addToast(`Parameters mapped to ${capId}`, "success");
                                    }}
                                  />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}

                    <button 
                      onClick={handleCompile}
                      disabled={!aiResult?.steps || aiResult.steps.length === 0}
                      className="w-full bg-brand-accent text-white font-bold py-6 uppercase tracking-[0.2em] mt-8 shadow-[4px_4px_0_0_#121212] active:shadow-none active:translate-y-1 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      Assemble jdCard Artifact
                    </button>
                  </div>
                </motion.div>
              )}

              {activeView === 'test' && (
                <motion.div
                  key="test"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <TestStage 
                    capabilities={capabilities} 
                    onComplete={() => setActiveView('lab')} 
                    acceptanceTests={acceptanceTests}
                    setAcceptanceTests={setAcceptanceTests}
                  />
                </motion.div>
              )}

              {activeView === 'lab' && (
                <motion.div
                  key="lab"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-8"
                >
                  <div className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]">
                    <div className="mb-8">
                      <h2 className="font-serif italic text-4xl mb-4">Execution Runtime</h2>
                      <div className="flex items-center justify-between mb-8">
                        <p className="text-gray-500 font-mono text-xs uppercase tracking-tight">Stage 04 // Graph Traversal Lab</p>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer group">
                            <span className={cn("mono-label transition-colors", !writeEnabled ? "text-brand-accent font-bold" : "text-gray-400 group-hover:text-brand-ink")}>Simulation</span>
                            <div 
                              onClick={toggleWriteMode}
                              className="w-10 h-5 bg-gray-200 border-2 border-brand-ink relative shadow-[1px_1px_0_0_#121212]"
                            >
                              <div className={cn(
                                "absolute top-0 bottom-0 w-4 bg-brand-ink transition-all",
                                writeEnabled ? "right-0" : "left-0"
                              )} />
                            </div>
                            <span className={cn("mono-label transition-colors", writeEnabled ? "text-brand-accent font-bold" : "text-gray-400 group-hover:text-brand-ink")}>Live Host</span>
                          </label>
                        </div>
                      </div>
                      
                      {jdCard && (
                        <div className="mb-8">
                          <FlowVisualizer jdCard={jdCard} />
                        </div>
                      )}

                      {/* Visual Loader & Progress of Execution Steps */}
                      {jdCard && (
                        <div className="mb-8 bg-white border-2 border-brand-ink p-6 rounded-xl shadow-[4px_4px_0_0_#D1D1D1]">
                          <h3 className="font-serif italic text-lg mb-4 flex items-center justify-between">
                            <span>Execution Flow Steps</span>
                            {isExecuting && (
                              <span className="mono-label text-[10px] text-brand-accent animate-pulse uppercase">Active Processing</span>
                            )}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {(Object.values(jdCard.executionGraph.nodes) as ExecutionNode[]).map((node) => {
                              const status = nodeStatuses[node.id] || 'PENDING';
                              return (
                                <div 
                                  key={node.id} 
                                  className={cn(
                                    "p-3 border-2 transition-all flex items-center justify-between rounded-lg",
                                    status === 'SUCCESS' ? "border-green-400 bg-green-50/30" :
                                    status === 'FAILED' ? "border-red-400 bg-red-50/30" :
                                    status === 'RUNNING' ? "border-brand-accent bg-blue-50/30 animate-pulse" : "border-gray-200 bg-gray-50/30"
                                  )}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={cn(
                                      "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white",
                                      status === 'SUCCESS' ? "bg-green-500" :
                                      status === 'FAILED' ? "bg-red-500" :
                                      status === 'RUNNING' ? "bg-blue-500 animate-spin" : "bg-gray-400"
                                    )}>
                                      {status === 'SUCCESS' ? '✓' :
                                       status === 'FAILED' ? '✗' :
                                       status === 'RUNNING' ? '↻' : '○'}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-sans font-medium text-xs text-brand-ink truncate">{node.capability?.summary || node.id}</p>
                                      <p className="font-mono text-[9px] text-gray-500 truncate">{node.verb} {node.path}</p>
                                    </div>
                                  </div>
                                  <span className={cn(
                                    "font-mono text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ml-2 flex-shrink-0",
                                    status === 'SUCCESS' ? "bg-green-100 text-green-700" :
                                    status === 'FAILED' ? "bg-red-100 text-red-700" :
                                    status === 'RUNNING' ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                                  )}>
                                    {status}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="bg-[#121212] p-6 text-white font-mono text-[11px] leading-relaxed relative overflow-hidden min-h-[300px]">
                      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                        <Code2 size={120} />
                      </div>
                      <div className="flex items-center gap-2 mb-4 text-[#00FF00]">
                        <div className={cn("w-2 h-2 bg-[#00FF00] rounded-full", isExecuting && "animate-pulse")} />
                        <span className="tracking-widest uppercase">system.log</span>
                      </div>
                      <div className="space-y-1">
                        {executionLogs.map((log, i) => (
                          <div key={i} className={cn(
                            "opacity-0 animate-in fade-in slide-in-from-left-2 duration-300 fill-mode-forwards",
                            log.includes('COMPLETE') ? "text-blue-400" :
                            log.includes('PASSED') ? "text-green-400" :
                            log.includes('FAILED') ? "text-red-400" :
                            log.includes('TERMINATED') ? "text-yellow-400" : "text-gray-400"
                          )}>
                            {log}
                          </div>
                        ))}
                        {isExecuting && (
                          <div className="text-[#00FF00] mt-2 animate-pulse">_ EXECUTION_IN_PROGRESS ...</div>
                        )}
                        {!isExecuting && executionLogs.length === 0 && (
                          <div className="text-gray-600 italic">SYSTEM_READY // AWAIT_INITIALIZATION</div>
                        )}
                      </div>
                    </div>

                    <button 
                      onClick={runExecution}
                      disabled={isExecuting}
                      className={cn(
                        "w-full font-bold py-6 mt-8 uppercase tracking-[0.2em] transition-all",
                        isExecuting ? "bg-gray-200 text-gray-500 cursor-not-allowed" : "bg-brand-ink text-white hover:bg-brand-accent shadow-[4px_4px_0_0_#121212] active:translate-y-1 active:shadow-none"
                      )}
                    >
                      {isExecuting ? "Sequence Active ..." : "Initialize Traversal"}
                    </button>
                  </div>

                  {/* Assertion Results Display */}
                  {testValidationResults.length > 0 && (
                    <div className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="font-serif italic text-3xl">Validation Report</h3>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="text-green-500" size={16} />
                          <span className="mono-label text-xs uppercase">Contract Integrity</span>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {testValidationResults.map((test, i) => (
                          <div key={i} className={cn(
                            "p-4 border-2 flex items-center justify-between",
                            test.passed ? "border-green-100 bg-green-50" : "border-red-100 bg-red-50"
                          )}>
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "w-6 h-6 rounded-full flex items-center justify-center font-mono text-[9px] font-bold text-white",
                                test.passed ? "bg-green-500" : "bg-red-500"
                              )}>
                                {test.passed ? 'OK' : '!'}
                              </div>
                              <div>
                                <code className="text-xs font-bold text-brand-ink block">{test.condition}</code>
                                {test.error && <p className="text-[9px] text-red-600 font-mono mt-1">FAILURE_MESSAGE: {test.error}</p>}
                              </div>
                            </div>
                            <span className={cn(
                              "font-mono text-[10px] font-bold uppercase",
                              test.passed ? "text-green-600" : "text-red-500"
                            )}>
                              {test.passed ? 'PASSED' : 'FAILED'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeView === 'preview' && (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-8"
                >
                  <div className="bg-white border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#D1D1D1]">
                    <div className="mb-8 flex justify-between items-end">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h2 className="font-serif italic text-4xl">UI Projection</h2>
                          <span className="px-2 py-0.5 bg-brand-ink text-white font-mono text-[10px] font-bold rounded">v{jdCard?.version || '1.0.0'}</span>
                        </div>
                        <p className="text-gray-500 font-mono text-xs uppercase tracking-tight">Stage 05 // Schema Surface Interface</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="mono-label bg-gray-100 px-2 py-1">Nodes: {Object.keys(executionResult).length}</div>
                        <div className="mono-label bg-brand-accent/10 text-brand-accent px-2 py-1">Interactive_Tool</div>
                      </div>
                    </div>

                    <div className="space-y-12">
                      {/* Configuration Panel */}
                      <div className="bg-gray-50 border-2 border-brand-ink p-6 rounded-xl shadow-[4px_4px_0_0_#D1D1D1]">
                        <div className="flex items-center gap-2 mb-6 border-b border-brand-line pb-3">
                          <Settings2 size={16} />
                          <h3 className="mono-label font-bold">Runtime Configuration</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <label className="mono-label text-[10px]">API_ENDPOINT_ROOT</label>
                            <input 
                              value={specUrl}
                              onChange={(e) => setSpecUrl(e.target.value)}
                              className="w-full bg-white border border-brand-line p-2 font-mono text-[10px] focus:border-brand-ink outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="mono-label text-[10px]">AUTH_TOKEN_BEARER</label>
                            <input 
                              type="password"
                              value={customApiKey}
                              onChange={(e) => setCustomApiKey(e.target.value)}
                              className="w-full bg-white border border-brand-line p-2 font-mono text-[10px] focus:border-brand-ink outline-none"
                              placeholder="••••••••••••••••"
                            />
                          </div>
                        </div>
                      </div>

                      {jdCard && (
                        <UIEngine 
                          jdCard={jdCard}
                          executionResults={executionResult}
                          selectedItems={selectedRows}
                          onSelectionChange={(nodeId, items) => setSelectedRows(prev => ({ ...prev, [nodeId]: items }))}
                          onActionExecute={runExecution}
                        />
                      )}

                      {/* Interactive Pipeline Input Generation */}
                      {jdCard && (
                        <div className="space-y-8 pt-12 border-t-2 border-brand-ink">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-brand-accent text-white rounded-lg shadow-[2px_2px_0_0_#121212]">
                                <Layers size={18} />
                              </div>
                              <div>
                                <h3 className="font-serif italic text-2xl">Pipeline Integration Parameters</h3>
                                <p className="text-[9px] font-mono text-gray-400 uppercase tracking-widest">Dynamic_State_Injection</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full border border-brand-line">
                              <div className="w-1.5 h-1.5 bg-brand-accent animate-pulse rounded-full" />
                              <span className="mono-label text-[9px]">AWAITING_INPUTS</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-6">
                            {(Object.values(jdCard.executionGraph.nodes) as ExecutionNode[]).map((node, nodeIdx) => {
                              const hasInputs = node.capability?.inputSchema?.properties && Object.keys(node.capability.inputSchema.properties).length > 0;
                              if (!hasInputs || !node.capability) return null;
                              
                              const isCompleted = !!executionResult[node.id];
                              
                              return (
                                <div key={node.id} className={cn(
                                  "group relative border-2 transition-all rounded-xl overflow-hidden",
                                  isCompleted ? "border-brand-line opacity-60" : "border-brand-ink bg-white shadow-[6px_6px_0_0_#D1D1D1]"
                                )}>
                                  <div className={cn(
                                    "p-4 flex items-center justify-between border-b-2",
                                    isCompleted ? "bg-gray-50 border-brand-line" : "bg-brand-ink text-white border-brand-ink"
                                  )}>
                                    <div className="flex items-center gap-3">
                                      <div className="font-mono text-[10px] font-bold opacity-50">NODE_0{nodeIdx + 1}</div>
                                      <h4 className="font-bold text-xs uppercase tracking-tight truncate max-w-[200px]">{node.id}</h4>
                                      {isCompleted && <CheckCircle size={14} className="text-green-500" />}
                                    </div>
                                    <div className="mono-label text-[9px] opacity-70">
                                      METHOD: {node.capability.method} // PATH: {node.capability.path}
                                    </div>
                                  </div>
                                  <div className="p-6">
                                    <SchemaForm 
                                      title={`Configuration: ${node.capability.summary || node.id}`}
                                      schema={node.capability.inputSchema}
                                      onSubmit={(data) => {
                                        setNodeInputs(prev => ({ ...prev, [node.id]: data }));
                                        addToast(`Configuration Cached: ${node.id}`, "success");
                                      }}
                                    />
                                    {nodeInputs[node.id] && (
                                      <div className="mt-4 p-3 bg-gray-50 border-2 border-brand-ink/10 rounded-lg font-mono text-[9px] text-gray-500 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <Code2 size={12} />
                                          <span>CACHED_INPUT_PAYLOAD: {Object.keys(nodeInputs[node.id]).length} FIELDS</span>
                                        </div>
                                        <button 
                                          onClick={() => setNodeInputs(prev => {
                                            const next = { ...prev };
                                            delete next[node.id];
                                            return next;
                                          })}
                                          className="text-red-400 hover:text-red-600 transition-colors"
                                        >
                                          PURGE_CACHE
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {Object.keys(executionResult).length === 0 && !isExecuting && (
                        <div className="py-20 border-2 border-dashed border-brand-line flex flex-col items-center justify-center text-gray-300 italic font-serif">
                          No experimental data collected yet.
                        </div>
                      )}
                    </div>
                  </div>

                  {jdCard && (
                    <div className="bg-[#121212] border-2 border-brand-ink p-8 shadow-[8px_8px_0_0_#121212] mt-8">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
                        <div className="flex items-center gap-3">
                          <FileJson className="text-brand-accent" size={24} />
                          <div>
                            <h3 className="text-white font-bold uppercase tracking-widest text-sm">Portable Artifact Bundle</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-green-400 font-mono text-[9px] border border-green-400 px-1 py-0.5 rounded-sm">VALIDATED_SCHEMA_V1</span>
                              <span className="text-gray-500 font-mono text-[9px]">v{jdCard.version}</span>
                              <span className="text-gray-500 font-mono text-[9px]">SIZE: {(JSON.stringify(jdCard).length / 1024).toFixed(2)} KB</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <button 
                            onClick={() => exportService.downloadAsJson(jdCard)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-transparent border border-white/20 text-white font-bold text-[10px] px-4 py-2 uppercase tracking-widest hover:bg-white hover:text-brand-ink transition-all active:translate-y-0.5"
                          >
                            <FileJson size={14} />
                            Raw JSON
                          </button>
                          <button 
                            onClick={() => exportService.downloadAsHtml(jdCard)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-transparent border border-white/20 text-white font-bold text-[10px] px-4 py-2 uppercase tracking-widest hover:bg-white hover:text-brand-ink transition-all active:translate-y-0.5"
                          >
                            <ExternalLink size={14} />
                            HTML Bundle
                          </button>
                          <button 
                            onClick={() => exportService.downloadAsReact(jdCard)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-brand-accent text-white font-bold text-[10px] px-4 py-2 uppercase tracking-widest hover:bg-white hover:text-brand-ink transition-all active:translate-y-0.5"
                          >
                            <Code2 size={14} />
                            React Code
                          </button>
                        </div>
                      </div>
                      <div className="bg-white/5 p-4 overflow-auto max-h-[300px] no-scrollbar">
                        <pre className="text-[10px] font-mono text-gray-400">
                          {JSON.stringify(jdCard, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
              {activeView === 'history' && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <RunHistory onReRun={handleRestoreHistory} />
                </motion.div>
              )}
              {activeView === 'versions' && (
                <motion.div
                  key="versions"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <VersionHistory 
                    currentVersion={jdCard?.version || '1.0.0'} 
                    history={versionHistory} 
                    onRevert={handleRevert} 
                  />
                </motion.div>
              )}
              {activeView === 'about' && (
                <motion.div
                  key="about"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <AboutPage
                    initialTab={aboutTab}
                    onStartBuilding={() => setActiveView('spec')}
                    onReplayOnboarding={handleResetOnboarding}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Side Info Rail */}
          {activeView !== 'about' && (
            <aside className="col-span-12 lg:col-span-4 space-y-6">
              <div className="border-2 border-brand-ink p-6 bg-white">
                <h3 className="mono-label mb-4 opacity-100 flex items-center gap-2 text-brand-ink">
                  <Info size={12} />
                  Capability Graph State
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-brand-line border-dashed">
                    <span className="font-mono text-[10px] text-gray-500 uppercase">Available Nodes</span>
                    <span className="font-mono text-xs font-bold tabular-nums">{capabilities.length || "0"}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-brand-line border-dashed">
                    <span className="font-mono text-[10px] text-gray-500 uppercase">Safe Vertices</span>
                    <span className="font-mono text-xs font-bold tabular-nums">{capabilities.filter(c => c.isRead).length || "0"}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-brand-line border-dashed">
                    <span className="font-mono text-[10px] text-gray-500 uppercase">Engine Status</span>
                    <span className={cn(
                      "font-mono text-[10px] font-bold px-2 py-0.5 rounded-sm",
                      capabilities.length > 0 ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                    )}>
                      {capabilities.length > 0 ? "STABLE_IDLE" : "AWAITING_INPUT"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-2 border-brand-accent p-6 bg-brand-accent/5 space-y-4">
                <h3 className="mono-label text-brand-accent opacity-100">Project Context</h3>
                <p className="text-[11px] font-serif italic text-gray-600 leading-relaxed">
                  API2UI uses a layered orchestration compiler to map semantic intent to normalized capability graphs. All executions are auditable and schema-constrained by default.
                </p>
                <div className="flex flex-wrap gap-3 pt-2 border-t border-brand-accent/20 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => openAboutTab('overview')}
                    className="text-brand-ink hover:text-brand-accent underline underline-offset-4 transition-colors"
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => openAboutTab('manual')}
                    className="text-brand-ink hover:text-brand-accent underline underline-offset-4 transition-colors"
                  >
                    Manual
                  </button>
                  <button
                    type="button"
                    onClick={() => openAboutTab('faq')}
                    className="text-brand-ink hover:text-brand-accent underline underline-offset-4 transition-colors"
                  >
                    FAQ
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-brand-line mt-20 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="mono-label">© 2026 API2UI Studio</div>
        <div className="flex gap-8 mono-label">
          <button onClick={() => openAboutTab('overview')} className="hover:text-brand-accent transition-colors">Overview</button>
          <button onClick={() => openAboutTab('manual')} className="hover:text-brand-accent transition-colors">Manual</button>
          <button onClick={() => openAboutTab('faq')} className="hover:text-brand-accent transition-colors">FAQ</button>
          <button onClick={handleResetOnboarding} className="hover:text-brand-accent transition-colors">Tour</button>
        </div>
      </footer>
      <AnimatePresence>
        {showWriteConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-brand-ink/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white border-2 border-brand-ink max-w-md w-full p-8 shadow-[12px_12px_0_0_#ef4444]"
            >
              <div className="flex items-center gap-4 text-red-500 mb-6">
                <ShieldAlert size={48} />
                <h3 className="text-2xl font-bold tracking-tighter uppercase leading-none">Security Elevation Required</h3>
              </div>
              <p className="font-mono text-sm text-gray-600 mb-8 leading-relaxed">
                You are attempting to enable <span className="font-bold text-brand-ink">MUTATION_WRITE_ENABLED</span>. This mode allows the execution of state-changing operations (POST, PUT, DELETE).
                <br /><br />
                Ensure you have the necessary authorization and are aware of potential data impacts on the target environment.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmWriteMode}
                  className="w-full bg-red-500 text-white font-bold py-4 uppercase tracking-[0.2em] shadow-[4px_4px_0_0_#121212] active:translate-y-1 active:shadow-none transition-all"
                >
                  Confirm Elevation
                </button>
                <button 
                  onClick={() => setShowWriteConfirm(false)}
                  className="w-full bg-white text-brand-ink border-2 border-brand-ink font-bold py-4 uppercase tracking-[0.2em]"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <OnboardingStepper
        isOpen={showOnboarding}
        onComplete={handleCompleteOnboarding}
        onSkip={() => handleCompleteOnboarding()}
      />
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onboardingCompleted={onboardingCompleted}
        onResetOnboarding={handleResetOnboarding}
        onOpenAbout={() => openAboutTab('overview')}
        autoFixEnabled={autoFixEnabled}
        setAutoFixEnabled={setAutoFixEnabled}
      />
      <Toasts toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
