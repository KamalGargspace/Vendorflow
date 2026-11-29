# VendorFlow — AI-Powered Vendor Onboarding System

VendorFlow is a full-stack MERN (MongoDB, Express, React, Node.js) vendor onboarding and procurement compliance application built with JavaScript (`.js` / `.jsx`). It pairs deterministic backend validation rules with Google Gemini structured AI compliance reviews, Google Identity Services authentication, private Cloudinary document storage, and strict per-user data isolation.

**Live Demo:** [https://vendorflow-frontend-2xuc.onrender.com](https://vendorflow-frontend-2xuc.onrender.com)

---

## Key Features

- **Google Identity Services Authentication**: Verifies Google ID tokens server-side with `google-auth-library` (`sub` identity claim) and issues signed JWTs in HTTP-only, `SameSite` cookies.
- **Strict User-Specific Data Isolation**: Every vendor, document, workflow run, and audit log is scoped to the authenticated user (`userId`) with centralized ownership verification on every read, update, and delete.
- **13-Stage Backend Onboarding Workflow**: Executes synchronously on the backend, persisting stage timestamps, summaries, and results in MongoDB (`WorkflowRun`) alongside an immutable `AuditLog`.
- **Deterministic Business Rules**:
  - Required field & email validation
  - Country-specific Tax ID format checks (`US`, `IN`, `GB`/`UK`, `DE`, `FR`, `CA`, `SG`, `AU`, plus generic fallback)
  - Required document checklist verification
  - Legal company name vs. bank account holder name matching
  - Duplicate vendor detection per user workspace
- **Gemini AI Structured Review (`@google/genai`)**: Redacts sensitive bank account numbers and full Tax IDs before requesting JSON output, validates responses with Zod, and gracefully completes deterministic checks if Gemini is unavailable or fails.
- **Private Document Storage**: Uses Multer (PDF, PNG, JPEG validation + magic-byte signature verification) with private Cloudinary uploads and short-lived signed access URLs (plus a development-only local storage fallback).
- **Procurement SaaS Interface**: Responsive light-theme React dashboard with KPI cards, Recharts status distribution chart, searchable/filterable/paginated vendor table, multi-section onboarding form with demo presets, and live stage timeline.

---

## Technology Stack

- **Frontend (`frontend/`)**: React 18, Vite, JavaScript (JSX), Tailwind CSS, shadcn/ui-style primitives, React Router, TanStack Query, React Hook Form + Zod, Recharts, Lucide React.
- **Backend (`backend/`)**: Node.js (ES Modules), Express, Mongoose (MongoDB Atlas), Zod, `google-auth-library`, `@google/genai`, Multer, Cloudinary, `jsonwebtoken`, `cookie-parser`, Helmet, CORS, `express-rate-limit`.
- **Tooling & Testing**: ESLint, Prettier, `dotenv`, `nodemon`, Vitest, Supertest, `mongodb-memory-server`.

---

## Architecture & Folder Structure

```text
vendorflow/
├── backend/
│   ├── src/
│   │   ├── config/          # Env validation (Zod), MongoDB & Cloudinary config
│   │   ├── controllers/     # Thin HTTP handlers (auth, vendor, document, workflow, dashboard)
│   │   ├── middleware/      # Auth, ownership checks, Multer upload, Zod validate, rate limit, error
│   │   ├── models/          # Mongoose schemas: User, Vendor, Document, WorkflowRun, AuditLog
│   │   ├── routes/          # Express route definitions under /api
│   │   ├── scripts/         # Demo seed script (seedDemo.js)
│   │   ├── services/        # Business logic: auth, vendor, document, storage, validation, gemini, decision, workflow, audit, dashboard
│   │   ├── utils/           # Structured redacting logger & API response helpers
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js           # Express app factory
│   │   └── server.js        # Entry point
│   ├── tests/               # Vitest + Supertest + mongodb-memory-server test suites
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Fetch clients (credentials: 'include')
│   │   ├── components/      # ui/, layout/ (AppSidebar, AppHeader), shared/ (DataTable, WorkflowTimeline, DocumentList, etc.)
│   │   ├── context/         # AuthContext & AuthProvider
│   │   ├── features/        # Demo scenario presets
│   │   ├── hooks/           # TanStack Query & auth hooks
│   │   ├── lib/             # Formatting utilities & test
│   │   ├── pages/           # Login, Dashboard, Vendors, NewVendor, VendorDetails, WorkflowRuns, WorkflowRunDetails, NotFound
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── docs/
│   └── workflow.md          # Onboarding stages & deterministic decision rules
├── .gitignore
├── .prettierrc
└── package.json
```

---

## Prerequisites

- **Node.js**: v20+ (v22 LTS recommended) and **npm** v10+
- **MongoDB Atlas** cluster (or MongoDB connection string)
- **Google Cloud Project** with Web OAuth Client ID
- **Google AI Studio** API key (for Gemini review)
- **Cloudinary** account (optional in development; falls back to local dev storage)

---

## Installation & Environment Setup

1. Install all dependencies from the repository root:
   ```bash
   npm run install:all
   ```

2. Create environment files from the templates:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Configure `backend/.env`:
   - `PORT=5001`
   - `NODE_ENV=development`
   - `CLIENT_URL=http://localhost:5173`
   - `MONGODB_URI=` your MongoDB Atlas SRV connection string (including `/vendorflow` database name)
   - `GOOGLE_CLIENT_ID=` your Google OAuth 2.0 Web Client ID
   - `JWT_SECRET=` a strong random 32+ character string
   - `GEMINI_API_KEY=` your Gemini API key
   - `GEMINI_MODEL=gemini-3.5-flash`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional in development; required in production)

4. Configure `frontend/.env`:
   - `VITE_API_URL=http://localhost:5001/api`
   - `VITE_GOOGLE_CLIENT_ID=` the same Google OAuth 2.0 Web Client ID

---

## External Service Setup Guides

### Google Sign-In (Google Identity Services)
1. Open [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
2. Go to **APIs & Services → OAuth consent screen**, configure External/Internal, and add your Google account under **Test users** if the app is in Testing status.
3. Go to **Credentials → Create Credentials → OAuth client ID → Web application**.
4. Under **Authorized JavaScript origins**, add `http://localhost:5173` (and your production frontend origin when deploying).
5. Copy the **Client ID** into `backend/.env` (`GOOGLE_CLIENT_ID`) and `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`).

### MongoDB Atlas
1. Create a cluster in [MongoDB Atlas](https://cloud.mongodb.com/).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for development).
4. Click **Connect → Drivers and Client Libraries → Node.js**, copy the `mongodb+srv://...` URI, insert your password and `/vendorflow` database name, and set `MONGODB_URI` in `backend/.env`.

### Gemini API
1. Open [Google AI Studio](https://aistudio.google.com/) and create an API key.
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash` in `backend/.env`.

### Cloudinary Private Storage
1. Create an account at [Cloudinary](https://cloudinary.com/).
2. Copy **Cloud Name**, **API Key**, and **API Secret** from your dashboard into `backend/.env`.
3. Uploads use `type: 'authenticated'` so files are never exposed via public URLs; temporary signed URLs are generated only after backend ownership verification.

---

## Running the Application

Run both backend and frontend concurrently from the root:
```bash
npm run dev
```

Or run them separately:
```bash
npm run dev:backend   # http://localhost:5001
npm run dev:frontend  # http://localhost:5173
```

---

## Testing & Verification

Run all backend and frontend tests:
```bash
npm test
```

Run linting and production build:
```bash
npm run lint
npm run build
```

---

## Demo Scenarios

You can demonstrate all four core scenarios immediately in two ways:
1. **UI One-Click Presets**: Sign in → go to **New Vendor** → click any preset in the **Quick Demo Presets** bar:
   - **Normal Vendor**: Complete fields, valid US EIN, matching bank name (attach 3 PDFs/images to test full `approved` outcome).
   - **Missing Document / Incomplete Info**: Submit with missing documents → `pending` with generated follow-up message.
   - **Company / Bank Name Mismatch**: Legal name differs from bank holder name → `pending` + `high` risk.
   - **Duplicate Vendor**: Submit after Normal Vendor → duplicate flagged (`pending`, blocked from automatic approval).
2. **CLI Seed Script** (after signing in once via the UI):
   ```bash
   npm run seed -- your-google-email@example.com
   ```

---

## Deployment Notes

- Set `NODE_ENV=production`, `CLIENT_URL=https://your-frontend-domain`, and configure all Cloudinary credentials in your backend host (Render, Railway, Fly.io, etc.).
- Add your production frontend domain to Google Cloud OAuth **Authorized JavaScript origins**.
- Ensure `COOKIE_DOMAIN` is configured appropriately if serving frontend and API on subdomains of the same root domain; cross-domain deployments use `SameSite=None; Secure` cookies over HTTPS.

---

## Known Limitations

- The workflow executes synchronously during `POST /api/vendors/:id/process` for MVP simplicity; high-volume production deployments should move stage execution to a durable job queue (e.g., BullMQ + Redis).
- Gemini evaluates sanitized profile metadata, validation outcomes, and untrusted document metadata; it does not currently perform OCR parsing on binary PDF/image pixels.
- Local disk file storage (`backend/uploads/`) is strictly for development when Cloudinary credentials are omitted and is disabled in `NODE_ENV=production`.
