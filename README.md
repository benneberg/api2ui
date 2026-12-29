# API2UI Studio

> A schema-constrained orchestration compiler that turns OpenAPI specifications and natural language intent into interactive dashboards and verified execution graphs.

[![CI](https://github.com/benneberg/api2ui/actions/workflows/ci.yml/badge.svg)](https://github.com/benneberg/api2ui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF.svg)](https://vitejs.dev/)
[![Gemini AI](https://img.shields.io/badge/Gemini-AI-4285F4.svg)](https://ai.google.dev/)

**Live Demo:** [API2UI Studio Preview](https://ais-pre-g6fcp5h5pvot4pjvkl7qyr-56044438869.europe-west2.run.app)

---

## The Problem It Solves

Building internal tools or testing complex API workflows usually requires writing significant boilerplate frontend code. Developers often resort to Postman or Swagger UI, which lack the ability to stitch together multi-step business logic into a cohesive, visual user interface. **API2UI Studio** bridges this gap by translating natural language intent into deterministic, schema-constrained API execution graphs.

## Key Features

- **Spec to UI in Seconds:** Ingest an OpenAPI 3.0 or 3.1 JSON specification to normalize endpoints into a Capability Graph with automatic heuristic repair reports.
- **Intelligent Planning:** Describe a goal in plain language (or choose an intention blueprint) and map it strictly to verified API capabilities using Gemini, OpenRouter, or Groq.
- **Safe Sandbox Execution & Diagnostics:** Read-only mode is enforced by default. Run automated endpoint health sweeps (with ID harvesting and schema-aware parameter defaults) and evaluate acceptance criteria safely without arbitrary code execution.
- **Portable `JDCard` Artifacts:** Save projects locally with semantic version snapshots, browse run history, and export workflows as raw JSON, standalone HTML bundles, or React TypeScript components.
- **Guided Onboarding & Built-in Documentation:** Includes a 5-step onboarding stepper (remembered in `localStorage` and resettable from Settings) plus an About section with Overview, Detailed Manual, and searchable FAQ accordion tabs.

## Architecture & Security

The platform operates on a bi-modal React + Express architecture:

1. **Client (React + Vite):** Handles UI orchestration, `JDCard` state management, visual graph rendering, safe acceptance-test evaluation, onboarding, and documentation views.
2. **Server (Express + Gemini SDK):** Provides `/api/ai/extract` for intent mapping and `/api/proxy` for cross-origin API execution. Both routes apply rate limiting (`express-rate-limit`), and `/api/proxy` validates HTTP/HTTPS protocols, blocks loopback/private/link-local IPs (including DNS lookups), disables unsafe redirects, enforces timeouts, and supports an optional `PROXY_ALLOWED_HOSTS` allowlist.

**The Pipeline:**
`OpenAPI Spec` ➔ `Capability Graph` ➔ `AI Intent Matcher (/api/ai/extract)` ➔ `Deterministic Compiler` ➔ `JDCard Artifact` ➔ `Execution Runtime & Live UI`

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 20+
- Optional: A Gemini, OpenRouter, or Groq API key for AI intent extraction

### 1. Clone and Install

```bash
git clone https://github.com/benneberg/api2ui.git
cd api2ui
npm install  # or bun install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Add GEMINI_API_KEY=your_key_here
# Optional: set PROXY_ALLOWED_HOSTS=petstore3.swagger.io,api.example.com
```

### 3. Run Development Server

```bash
npm run dev  # Starts Vite middleware and Express backend on port 3000
```

### 4. Build for Production

```bash
npm run build
npm run start
```

### Testing & Typechecking

Vitest covers schema normalization (OpenAPI 3.0 & 3.1 fixtures), parameter satisfaction and query serialization, compiler DAG synthesis, safe acceptance-test evaluation, and mock data generation.

```bash
npm run lint
npm run test
```

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion
- **Backend:** Express, Node.js, `express-rate-limit`, esbuild
- **AI / Validation:** Google Gemini SDK (`@google/genai`), Ajv (`ajv-formats`)
- **Data / Mocking:** Faker.js, OpenAPI Specification
- **Visualization / Icons:** Recharts, Lucide React

## License

MIT — see [LICENSE](./LICENSE).
