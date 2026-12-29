export interface OnboardingStepItem {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  detail: string;
  iconKey: 'cpu' | 'database' | 'target' | 'shield' | 'layers';
  nextActionLabel: string;
  targetView?: 'spec' | 'intent' | 'plan' | 'test' | 'lab' | 'preview' | 'about';
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface FAQCategory {
  id: string;
  title: string;
  items: FAQItem[];
}

export interface ManualSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  paragraphs: string[];
  bullets?: string[];
  codeExample?: {
    label: string;
    content: string;
  };
  tip?: string;
}

export const ONBOARDING_STORAGE_KEY = 'api2ui_onboarding_completed';

export const ONBOARDING_STEPS: OnboardingStepItem[] = [
  {
    id: 'welcome',
    stepNumber: '01',
    title: 'Welcome to API2UI Studio',
    description: 'Turn any OpenAPI specification and a plain-language goal into a verified execution workflow and live operational UI.',
    detail: 'Every workflow compiles into a portable jdCard artifact with strict schema checks, read-only safety defaults, and zero manual glue code.',
    iconKey: 'cpu',
    nextActionLabel: 'Explore the pipeline'
  },
  {
    id: 'ingest',
    stepNumber: '02',
    title: 'Ingest Your OpenAPI Spec',
    description: 'Paste an OpenAPI 3.0 or 3.1 JSON URL in the Ingest stage to discover and normalize every endpoint into a Capability Graph.',
    detail: 'The preloaded Swagger Petstore v3 sandbox works out of the box. Enable Heuristic Auto-Fix to repair missing summaries or inferred types automatically.',
    iconKey: 'database',
    nextActionLabel: 'Next: Define intent',
    targetView: 'spec'
  },
  {
    id: 'intent',
    stepNumber: '03',
    title: 'Describe What You Want',
    description: 'Use natural language or an intention blueprint to state your goal. The AI intent matcher selects strictly from verified endpoints.',
    detail: 'The model only maps language to structured steps — it never executes requests directly. Choose between Gemini, OpenRouter, or Groq providers.',
    iconKey: 'target',
    nextActionLabel: 'Next: Compile & test',
    targetView: 'intent'
  },
  {
    id: 'safety',
    stepNumber: '04',
    title: 'Compile, Test & Simulate Safely',
    description: 'Review mapped parameters, assemble your jdCard, run read-only endpoint sweeps, and validate acceptance criteria before executing writes.',
    detail: 'Write mutations stay locked by default behind Read-Only mode. Enable write access only when you are ready to run state-changing requests.',
    iconKey: 'shield',
    nextActionLabel: 'Next: Preview & export',
    targetView: 'test'
  },
  {
    id: 'export',
    stepNumber: '05',
    title: 'Preview, Version & Export',
    description: 'Interact with generated tables and forms, revisit past runs, compare or revert semantic versions, and export standalone bundles.',
    detail: 'Download any compiled jdCard as raw JSON, an interactive HTML file, or a standalone React component — all saved locally in your browser.',
    iconKey: 'layers',
    nextActionLabel: 'Get Started',
    targetView: 'spec'
  }
];

export const OVERVIEW_CONTENT = {
  headline: 'API2UI Studio',
  tagline: 'A deterministic, schema-constrained compiler that translates OpenAPI specifications and natural language into interactive operational tools.',
  problem: {
    title: 'The problem it solves',
    body: 'Testing multi-step API workflows or building internal operations tools usually means stitching together brittle scripts, Postman collections, or boilerplate frontend forms. Traditional API explorers expose one endpoint at a time without connecting reads, filters, assertions, and safe write confirmations into a cohesive interface.'
  },
  audience: [
    {
      role: 'Backend & API Engineers',
      summary: 'Validate OpenAPI specs, spot missing metadata, and turn endpoint groups into testable operational dashboards in seconds.'
    },
    {
      role: 'QA & Reliability Engineers',
      summary: 'Run automated read-only endpoint sweeps, define contract acceptance tests, and inspect run histories with zero test harness setup.'
    },
    {
      role: 'Platform & Internal Tools Teams',
      summary: 'Prototype safe, auditable admin interfaces for non-technical operators without shipping custom frontend code for every workflow.'
    }
  ],
  valuePillars: [
    {
      title: 'Schema-Constrained Determinism',
      body: 'Language models translate intent into structured Planning IR only. A deterministic compiler validates and assembles every execution node against your real OpenAPI schema.'
    },
    {
      title: 'Read-Only Safety by Default',
      body: 'Diagnostic sweeps and dry runs never trigger POST, PUT, or DELETE mutations unless you explicitly confirm write elevation.'
    },
    {
      title: 'Portable jdCard Artifacts',
      body: 'Each workflow is saved as a versioned JSON artifact containing contracts, execution graphs, and UI projections you can export as JSON, HTML, or React.'
    },
    {
      title: 'Built-in Auditability',
      body: 'Track run history, review schema repair reports, evaluate acceptance criteria safely, and revert to earlier saved versions at any time.'
    }
  ],
  workflowSteps: [
    { step: '01', label: 'Ingest', detail: 'Normalize OpenAPI JSON into a Capability Graph.' },
    { step: '02', label: 'Intent', detail: 'Map plain English to structured workflow steps.' },
    { step: '03', label: 'Compile', detail: 'Review parameters and build a validated jdCard.' },
    { step: '04', label: 'Test & Run', detail: 'Sweep read endpoints, assert contracts, and execute.' },
    { step: '05', label: 'Preview & Export', detail: 'Interact with live UI and download portable bundles.' }
  ]
};

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'concepts',
    number: '01',
    title: 'Core Concepts & Architecture',
    summary: 'How API2UI Studio keeps AI translation strictly separated from deterministic execution.',
    paragraphs: [
      'API2UI Studio models every API integration through four composable artifacts: the Capability Graph, the IntentMap (Planning IR), the Execution DAG, and the jdCard.',
      'Your OpenAPI document serves as the single source of truth. When an AI provider extracts intent, it can only choose from capability IDs already normalized from that spec — preventing hallucinated routes or unsafe runtime execution.'
    ],
    bullets: [
      'Capability Graph: Normalized endpoints with resolved $ref links, required parameter lists, serialization rules, and safety classifications (READ_ONLY, MUTATES_DATA, REQUIRES_AUTH).',
      'IntentMap (Planning IR): A structured list of READ, FILTER, TRANSFORM, or MUTATE steps paired with inferred parameter values.',
      'jdCard Artifact: A single versioned JSON document encapsulating metadata, inbound intent contracts, acceptance tests, the execution DAG, and UI component projections.',
      'Hardened Proxy: Server-side routes forward approved public HTTP/HTTPS requests while blocking private/loopback networks and applying request rate limits.'
    ]
  },
  {
    id: 'step-by-step',
    number: '02',
    title: 'Step-by-Step Workspace Guide',
    summary: 'Walk through each stage from spec ingestion to versioned export.',
    paragraphs: [
      'Use the top stage bar to move sequentially or jump directly to any workspace view. Progress persists locally as you save projects and execute workflows.'
    ],
    bullets: [
      'Ingest: Enter an OpenAPI 3.0 or 3.1 JSON URL and click Build Capability Graph. Leave Heuristic Auto-Fix enabled to fill missing summaries, infer property types, and produce a repair report.',
      'Intent: Pick an Intention Blueprint or write a natural language goal. Choose Gemini, OpenRouter, or Groq, select a model, and click Extract & Rank to produce a step plan.',
      'Compile: Inspect every extracted step, click Configure to bind or override required parameters, then click Assemble jdCard Artifact to validate and compile the graph.',
      'Test: Define post-execution acceptance criteria assertions and click Perform Auto Sweep to test read-only endpoints in order — collection endpoints run first so real IDs can feed parameterized lookups.',
      'Lab: Visualize graph topology, inspect live step statuses and execution logs, and run Initialize Traversal. Keep Read-Only mode on for safe dry runs.',
      'Preview: Interact with projected tables, filters, charts, and forms. Export your jdCard as Raw JSON, an interactive HTML Bundle, or standalone React code.',
      'Runs & Versions: Reopen previous executions from Run History or revert a saved project to any prior semantic version snapshot.'
    ],
    codeExample: {
      label: 'Example Acceptance Criteria Expressions',
      content: `response.status_code == 200\nArray.isArray(response.body)\nresponse.length > 0\nresponse.body.status == "available" && response.status_code == 200`
    }
  },
  {
    id: 'workflows',
    number: '03',
    title: 'Common Workflows',
    summary: 'Practical patterns for everyday engineering and QA tasks.',
    paragraphs: [
      'Most teams use API2UI Studio for three repeatable workflows: rapid API discovery, continuous diagnostic sweeps, and safe data operations.'
    ],
    bullets: [
      'Read-Only Discovery: Load the Petstore v3 spec, enter "Find all available items and list their core attributes", compile, and run in Read-Only mode to explore live records in a sortable table.',
      'Endpoint Health Sweep: Jump straight to the Test stage after ingestion and run Perform Auto Sweep. Required query parameters (like status or tags) are populated from schema defaults, examples, or enums automatically.',
      'Controlled Mutation Workflow: Compile a READ -> MUTATE pipeline, inspect bound parameters and acceptance tests in Simulation mode, then explicitly enable Write Mode from the header only when ready to commit changes.',
      'Artifact Sharing: Save the project in the Library drawer, export the standalone HTML bundle or React component, and share it with teammates who need an instant interface.'
    ]
  },
  {
    id: 'best-practices',
    number: '04',
    title: 'Best Practices & Tips',
    summary: 'Get more accurate compilations and cleaner diagnostics from any OpenAPI document.',
    paragraphs: [
      'The quality of your compiled workflow mirrors the clarity of your OpenAPI schema and intent prompt. A few small habits make every run noticeably sharper.'
    ],
    bullets: [
      'Declare defaults and examples in your spec: The parameter satisfier and diagnostics sweep prioritize schema default, example, and enum values before falling back to generated mock data.',
      'Add explicit test hints in descriptions: Notes like "Use user1 for testing" are automatically recognized during diagnostics sweeps for parameterized path lookups.',
      'Keep acceptance tests concise: Write deterministic boolean assertions using ==, !=, >, >=, <, <=, &&, ||, and Array.isArray(...) — expressions run inside a safe evaluator without arbitrary code execution.',
      'Save named snapshots before large edits: Clicking Save increments the patch version automatically whenever your jdCard changes, preserving up to 10 snapshots per project.',
      'Use Library search and domain tags: Filter saved projects by domain keyword or node count as your collection grows.'
    ],
    tip: 'If you ever want to revisit the guided introduction, open Settings from the top bar or click Replay Onboarding Tour on the Overview tab.'
  }
];

export const FAQ_CATEGORIES: FAQCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    items: [
      {
        id: 'what-specs',
        question: 'Which API specification formats are supported?',
        answer: 'API2UI Studio ingests OpenAPI 3.0 and 3.1 JSON specifications over public HTTP/HTTPS URLs. When Heuristic Auto-Fix is enabled, missing summaries, inferred types, and broken internal $ref links are flagged in the repair report and repaired safely.'
      },
      {
        id: 'need-api-key',
        question: 'Do I need an AI API key to try the workspace?',
        answer: 'An API key is only needed when extracting intents via an LLM provider (configured server-side through environment secrets, or optionally supplied per session). Ingesting specs, running read-only diagnostics sweeps, reviewing saved projects, and inspecting exported artifacts all work immediately.'
      },
      {
        id: 'replay-onboarding',
        question: 'How do I view or reset the onboarding guide?',
        answer: 'Your completion choice is stored locally so returning users are not interrupted. You can relaunch the guide at any time from the Settings dialog in the top header or using the Replay Onboarding Tour button on the About Overview tab.'
      }
    ]
  },
  {
    id: 'compilation-execution',
    title: 'Compilation & Execution',
    items: [
      {
        id: 'missing-params',
        question: 'Why are some required query or path parameters filled automatically?',
        answer: 'During compilation and read-only sweeps, API2UI Studio reads the required array, parameter location, and explode settings from your OpenAPI spec. Missing values are resolved from schema defaults, explicit examples, enums, previously harvested collection IDs, and deterministic fallbacks before sending requests.'
      },
      {
        id: 'acceptance-tests',
        question: 'How do acceptance criteria assertions work?',
        answer: 'Assertions run after graph traversal completes inside a safe expression evaluator (no eval or dynamic Function execution). You can reference response, results, and data paths with comparisons such as response.status_code == 200 or Array.isArray(response.body).'
      },
      {
        id: 'compile-empty-steps',
        question: 'What should I do if the Compile stage shows no steps?',
        answer: 'Make sure you ingested a spec first so capabilities are available, then run Extract & Rank in the Intent stage with a clear description referencing the entities in your API (for example, pets, orders, or users).'
      }
    ]
  },
  {
    id: 'safety-troubleshooting',
    title: 'Safety & Troubleshooting',
    items: [
      {
        id: 'proxy-blocked',
        question: 'Why did a request return "Blocked Proxy Target"?',
        answer: 'For security, the server proxy only permits public HTTP and HTTPS endpoints and blocks loopback, link-local, or private IP ranges (as well as hosts excluded by PROXY_ALLOWED_HOSTS if configured on your server). Point your spec to a publicly reachable API or configure your deployment allowlist.'
      },
      {
        id: 'rate-limit',
        question: 'Why am I seeing a "Too many requests" message?',
        answer: 'Both /api/ai/extract (30 requests/minute) and /api/proxy (120 requests/minute) enforce rate limits to protect upstream API keys and prevent accidental floods. Wait briefly and retry.'
      },
      {
        id: 'write-mode',
        question: 'What happens when I switch from Read-Only to Write Mode?',
        answer: 'By default, Read-Only mode blocks POST, PUT, PATCH, and DELETE mutation nodes at runtime. Switching to Write Mode requires an explicit confirmation dialog and allows state-changing requests to execute against the target API.'
      }
    ]
  },
  {
    id: 'storage-exports',
    title: 'Storage & Exports',
    items: [
      {
        id: 'where-saved',
        question: 'Where are my projects, run history, and versions stored?',
        answer: 'Projects, version snapshots (last 10 per project), run history (last 20 executions), and onboarding completion state are stored in your browser’s localStorage. Clearing browser site data will reset them.'
      },
      {
        id: 'export-formats',
        question: 'What export formats are available for a compiled jdCard?',
        answer: 'From the Preview stage you can export the artifact as Raw JSON (for source control or tooling), a standalone interactive HTML Bundle (for sharing demos), or generated React TypeScript code (for customizing inside your own frontend app).'
      }
    ]
  }
];
