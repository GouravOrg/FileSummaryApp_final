# File Summary App

A React web app that lets users upload documents to UiPath Orchestrator, trigger an AI-powered RPA summarization agent, and view the results — all from the browser. Processing history is stored in UiPath Data Fabric and paginated for easy review.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (React SPA)                       │
│                                                                  │
│  ┌─────────────┐   ┌──────────────────┐   ┌──────────────────┐  │
│  │  LoginScreen │   │   FileSummary    │   │   HistoryView    │  │
│  │  (OAuth UI)  │   │  (Home tab)      │   │  (History tab)   │  │
│  └──────┬───────┘   └────────┬─────────┘   └────────┬─────────┘  │
│         │                   │                        │           │
│  ┌──────▼───────────────────▼────────────────────────▼─────────┐ │
│  │                   useAuth (AuthProvider)                     │ │
│  │             UiPath SDK · OAuth 2.0 PKCE · Token mgmt        │ │
│  └──────────────────────────┬───────────────────────────────────┘ │
│                             │                                    │
│  ┌──────────────────────────▼───────────────────────────────────┐ │
│  │              useOrchestratorAssets                           │ │
│  │    Fetches FileSummary_AgentProcessKey from Assets API       │ │
│  └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTPS (Bearer token)
              ┌────────────────▼────────────────┐
              │     UiPath Orchestrator API      │
              │   staging.api.uipath.com         │
              │                                  │
              │  ┌────────────┐ ┌─────────────┐  │
              │  │ Attachments│ │    Jobs      │  │
              │  │  (upload)  │ │  (StartJobs) │  │
              │  └────────────┘ └──────┬──────┘  │
              │  ┌────────────┐        │          │
              │  │   Assets   │        ▼          │
              │  │ (config)   │  ┌───────────┐    │
              │  └────────────┘  │ RPA Agent │    │
              │  ┌────────────┐  │(AI Summary│    │
              │  │Data Fabric │  │  Process) │    │
              │  │ (history)  │  └───────────┘    │
              │  └────────────┘                   │
              └─────────────────────────────────--┘
```

---

## File Processing Flow

```
User selects file
       │
       ▼
[ Validate config ]
  FOLDER_ID + AGENT_PROCESS_KEY from env / Orchestrator Asset
       │
       ▼
[ POST /odata/Attachments ]
  Create attachment record → get attachmentId + SAS URI
       │
       ▼
[ PUT file bytes → SAS URI ]
  Upload file to Orchestrator blob storage
  (dev: via Vite proxy /api/blob-upload to bypass CORS)
       │
       ▼
[ POST /odata/Jobs/StartJobs ]
  Start RPA agent with attachmentId in InputArguments
  → returns jobKey
       │
       ▼
[ Poll GET /odata/Jobs/GetByKey ]
  Every 4s (first 60s) → 8s (60s–5m) → 15s (5m+)
  Timeout: 20 minutes
       │
       ├── State: Faulted / Stopped → show error
       │
       └── State: Successful
              │
              ▼
       [ Parse OutputArguments ]
         outputSummary / summary / result / output
              │
              ├── HTML?       → render in sandboxed <iframe>
              ├── JSON report? → render DeviationReport component
              └── Plain text? → render StructuredSummary
              │
              ▼
       [ Save to Data Fabric ] (fire-and-forget)
         Extract key findings if HTML
         POST record to FileSummary entity
         Upload original file as attachment
```

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| UI Framework | React 19 + TypeScript 5.8 | Hooks-based, no external state library |
| Styling | Tailwind CSS 3.4 | Utility-first |
| Build Tool | Vite 7 | Dev proxy + custom blob upload middleware |
| Auth & SDK | `@uipath/uipath-typescript` | OAuth 2.0 PKCE, Orchestrator API, Assets, Data Fabric |
| Persistence | UiPath Data Fabric | History stored per-user in `FileSummary` entity |
| Config | `.env` + Orchestrator Assets | Assets override `.env` at runtime |

---

## Project Structure

```
src/
├── App.tsx                        # Root — auth guard, tab routing
├── settings.ts                    # getBootstrapConfig(), buildOrchestratorConfig()
├── types.ts                       # QueueItem type + daily localStorage helpers
├── hooks/
│   ├── useAuth.tsx                # AuthProvider + useAuth (OAuth, SDK init)
│   └── useOrchestratorAssets.ts  # Fetches AgentProcessKey from Orchestrator Assets
├── components/
│   ├── LoginScreen.tsx            # Pre-auth screen
│   ├── Sidebar.tsx                # Navigation, recent queue, user info
│   ├── FileSummary.tsx            # Upload, job start, polling, summary render
│   ├── HistoryView.tsx            # Data Fabric query, pagination (10/page)
│   └── report/                   # DeviationReport sub-components
│       ├── DeviationReport.tsx
│       ├── GradeBanner.tsx
│       ├── SummaryPanel.tsx
│       └── ...
vite.config.ts                     # Dev proxy + blob-upload middleware
uipath.json                        # UiPath hosting metadata
.env                               # Environment variables
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v20 or higher
- A [UiPath Automation Cloud](https://cloud.uipath.com) account
- An Orchestrator **Folder** with an AI summarization **Process** deployed
- A **Data Fabric** entity named `FileSummary` with fields: `username`, `filename`, `summary`

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `VITE_UIPATH_BASE_URL` | Orchestrator base URL (e.g. `https://staging.api.uipath.com`) |
| `VITE_UIPATH_CLIENT_ID` | OAuth App ID — UiPath Cloud → Admin → External Apps |
| `VITE_UIPATH_ORG_NAME` | Organization name (from your UiPath Cloud URL) |
| `VITE_UIPATH_TENANT_NAME` | Tenant name |
| `VITE_UIPATH_REDIRECT_URI` | Leave empty — app uses `window.location` automatically |
| `VITE_UIPATH_SCOPE` | OAuth scopes — keep the default value |
| `VITE_UIPATH_FOLDER_ID` | Orchestrator Folder ID (visible in URL: `/odata/Folders(1054381)`) |
| `VITE_UIPATH_AGENT_PROCESS_KEY` | Release Key (GUID) of the summarization process — fallback if Orchestrator Asset not set |

### 3. Register an External App in UiPath Cloud

1. Go to **Admin → External Apps → Add Application**
2. Type: **Non-Confidential Application**
3. Add redirect URIs:
   - `http://localhost:5175` (local dev)
   - `https://<your-org>.staging.uipath.host/<app-path>` (hosted)
4. Add scopes: `OR.Execution`, `OR.Jobs`, `OR.Folders`, `OR.Assets`, `OR.Administration`, `DataFabric.Data.Read`, `DataFabric.Data.Write`, `DataFabric.Schema.Read`
5. Copy the **App ID** → set as `VITE_UIPATH_CLIENT_ID`

### 4. Create the Orchestrator Asset (optional)

In your Orchestrator folder, create an asset named `FileSummary_AgentProcessKey` (type: Text) with the process Release Key as its value. This allows updating the process key without redeploying the app.

### 5. Configure your RPA process

The process must accept an input argument named `file` with this shape:

```json
{
  "file": {
    "ID": "<attachmentId>",
    "FullName": "<filename>",
    "MimeType": "<mime-type>",
    "Metadata": { "size": "<bytes>" }
  }
}
```

And return an output argument named `outputSummary` (string). HTML output is rendered in an iframe; JSON deviation reports are rendered as structured cards.

---

## Running Locally

```bash
npm run dev
```

Open [http://localhost:5175](http://localhost:5175).

The Vite dev server handles two CORS workarounds automatically:
- **Orchestrator proxy** — forwards `/gouravdemo/*` to UiPath Cloud server-side
- **Blob upload proxy** — relays `PUT` file uploads to Azure SAS URIs via `/api/blob-upload`

---

## Deploying to UiPath Orchestrator

### 1. Build

```bash
npm run build
```

Output: `dist/` folder (static SPA with relative asset paths).

### 2. Update `uipath.json`

Ensure `uipath.json` at the project root has the correct values — the UiPath hosting platform reads this file to configure the app's OAuth identity:

```json
{
  "scope": "...",
  "clientId": "<your-client-id>",
  "orgName": "<your-org>",
  "tenantName": "<your-tenant>",
  "baseUrl": "https://staging.api.uipath.com",
  "redirectUri": ""
}
```

### 3. Publish via Orchestrator

1. In Orchestrator, go to **Apps** (or the Apps portal)
2. Upload the `dist/` folder contents along with `uipath.json`
3. The hosted URL will be: `https://<org>.staging.uipath.host/<app-name>`
4. Register that URL as an additional redirect URI in your External App

### 4. Production CORS

API calls in production target `VITE_UIPATH_BASE_URL` directly (absolute URL). The UiPath-hosted environment handles CORS for requests originating from `*.uipath.host` origins. No reverse proxy is required when hosting through UiPath.

---

## Configuration Priority

| Config | Source | Overrides |
|---|---|---|
| Auth (Client ID, Org, Scope) | `.env` only | — |
| Folder ID | `.env` only | — |
| Agent Process Key | Orchestrator Asset `FileSummary_AgentProcessKey` | Falls back to `.env` if asset missing |

Runtime asset loading happens once after login. The button shows "Loading config…" until assets resolve.
