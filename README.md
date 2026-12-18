# Clario — AI Code Explainer for Beginners

Clario turns confusing code snippets, cryptic errors, and IDE screenshots into plain-English explanations, clean diffs, interactive step-by-step dry runs, and live in-browser experiments.

## Features

- **Chaos-to-Clarity Landing Experience**: Interactive Three.js WebGL symbol grid, GSAP ScrollTrigger 4-stage story, interactive dry-run showcase, Bento feature grid, language marquee, and full `prefers-reduced-motion` support.
- **Authentication & Persistent Workspace**: Firebase Authentication (Email/Password and Google Sign-In) with private Firestore history (`users/{uid}/doubts/{doubtId}`) and Firebase Storage for screenshot uploads.
- **Code & Vision Analysis**: Paste code (Monaco Editor with language auto-detection) or drag/drop/`Ctrl+V` a screenshot. Choose your depth: *Like I'm 10*, *Beginner*, or *Intermediate*.
- **7-Part Guided Result**:
  1. **Error Found**: Categorized badge (`Syntax`, `Runtime`, `Logic`, `Style`) and exact line highlights.
  2. **Why It Is Occurring**: Plain-English reasoning, everyday real-life analogy, and core concept cards.
  3. **How To Fix It**: Line-by-line before/after diff (`-` removed / `+` added), change reasons, and one-click copy.
  4. **Simplest Approach**: Beginner-friendly alternative plus plain-English time/space complexity.
  5. **Line-by-Line Explanation**: Every line translated into simple English.
  6. **Interactive Dry Run**: Toggle between Original (showing where it breaks) and Fixed code with a step-by-step playback table that highlights lines and animates variable states.
  7. **Try It Yourself Sandbox**: Editable Monaco editor executing Python (via Pyodide) and JavaScript (via a timeout-protected Web Worker) right in the browser, with `stdin` support and friendly runtime error explanations.
- **Context-Aware Follow-Up Chat**: Streaming SSE tutor chat with suggested prompt chips and automatic Firestore persistence.
- **Dual Theme**: Dark mode default with instant Light mode toggle.

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, GSAP (`ScrollTrigger`), Three.js, Lenis, React Router, Monaco Editor (`@monaco-editor/react`)
- **In-Browser Execution**: Pyodide (Python) & Sandboxed Web Worker (JavaScript)
- **Backend**: Node.js, Express, `@google/genai` (Gemini Interactions API, server-side only)
- **Database, Auth & Storage**: Firebase Authentication, Cloud Firestore, Firebase Storage

## Folder Structure

```text
├── server.ts                         # Express server + Gemini API routes + Vite middleware
├── firebase-blueprint.json           # Firestore entity & collection blueprint
├── firebase-applet-config.json       # Provisioned Firebase client configuration
├── firestore.rules                   # Hardened Firestore security rules
├── storage.rules                     # Firebase Storage security rules (users/{uid}/)
├── .env.example                      # Environment variable template
├── README.md                         # Project documentation
└── src/
    ├── App.tsx                       # Router & global providers
    ├── index.css                     # Tailwind v4 & dual-theme styles
    ├── types/clario.ts               # Shared TypeScript interfaces
    ├── contexts/
    │   ├── AuthContext.tsx           # Email/Password + Google auth & profile sync
    │   └── ThemeContext.tsx          # Dark/Light mode & reduced-motion state
    ├── lib/
    │   ├── firebase.ts               # Firebase initialization & structured error helper
    │   └── doubtsService.ts          # Firestore CRUD & Storage upload helpers
    ├── utils/
    │   ├── codeAnalysis.ts           # Language detection, JSON normalization, LCS diff
    │   ├── codeAnalysis.test.ts      # Unit tests (node:test)
    │   ├── codeRunner.ts             # JS Web Worker & Pyodide sandbox runners
    │   └── codeRunner.test.ts        # Runner classification unit tests
    ├── pages/
    │   ├── LandingPage.tsx           # Animated landing page
    │   ├── AuthPage.tsx              # Split-layout Sign in / Sign up
    │   └── DashboardPage.tsx         # Protected workspace & history coordinator
    └── components/
        ├── ProtectedRoute.tsx
        ├── ErrorBoundary.tsx
        ├── Toast.tsx
        ├── MagneticButton.tsx
        ├── landing/                  # 3D WebGL hero, GSAP story, dry-run & bento components
        ├── dashboard/                # HistorySidebar & NewDoubtPanel
        └── result/                   # AnalysisResultView, DryRunSection, TryItYourself, FollowUpChat
```

## Prerequisites

- Node.js `v22+`
- A Firebase project with Authentication, Firestore, and Storage enabled
- A Gemini API key (`GEMINI_API_KEY`) configured on the server

## Step-by-Step Setup

### 1. Firebase Project Setup
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (or use the provisioned project in `firebase-applet-config.json`).
2. **Authentication**: Go to **Build → Authentication → Sign-in method** and enable both **Email/Password** and **Google**.
3. **Firestore Database**: Go to **Build → Firestore Database** and ensure your database is provisioned, then deploy `firestore.rules` (`firebase deploy --only firestore:rules`).
4. **Firebase Storage**: Go to **Build → Storage**, click **Get started**, and deploy `storage.rules` (`firebase deploy --only storage`).

### 2. Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting environment):

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
PORT="3000"
```

> **Note**: Never expose `GEMINI_API_KEY` in frontend `VITE_*` variables. All AI requests are proxied through `/api/*` in `server.ts`.

### 3. Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Run Unit Tests & Type Checking

```bash
npx --yes tsx --test src/utils/codeAnalysis.test.ts src/utils/codeRunner.test.ts
npm run lint
```

### 5. Build & Deploy

```bash
npm run build
NODE_ENV=production npm start
```

Deploy `firestore.rules` and `storage.rules` via Firebase CLI:

```bash
firebase deploy --only firestore:rules,storage
```

## Firestore Security Rules Summary

- Default-deny catch-all (`allow read, write: if false`) at root.
- Users can only read/write their own `/users/{userId}` profile and `/users/{userId}/doubts/{doubtId}` documents (`request.auth.uid == userId` and `ownerId == request.auth.uid`).
- Strict field allowlists, string/array size limits, immutable `createdAt`/`ownerId`, and server `request.time` timestamp validation.
- Listing `/users` is disabled to protect user emails.

## Troubleshooting

- **`auth/operation-not-allowed`**: Enable **Email/Password** and **Google** providers in Firebase Console → Authentication → Sign-in method.
- **Screenshot upload fails**: Ensure Firebase Storage is initialized in your Firebase project and `storage.rules` is deployed.
- **AI returns 403 / 503**: Verify `GEMINI_API_KEY` is set in your server environment or AI Studio **Settings → Secrets** panel.
- **Python sandbox slow on first run**: Pyodide downloads the WebAssembly Python runtime (~10 MB) once on the first Python execution and caches it in the browser.
