# CollegeERP Frontend

Production-grade **React 19 + TypeScript (strict)** frontend for the **CollegeERP** ASP.NET Core (`.NET 10`) backend.

## Live Demo

- **Live App (Vercel):** [https://college-erp-frontend-snowy.vercel.app](https://college-erp-frontend-snowy.vercel.app)
- **Live API (Render):** [https://collegeerp-api.onrender.com](https://collegeerp-api.onrender.com)
- **Backend Repository:** [Gopalnegii/CollegeERP-Backend-ASP.NET-Core](https://github.com/Gopalnegii/CollegeERP-Backend-ASP.NET-Core)

> **Note:** The backend runs on Render's free tier, so the first request after ~15 minutes of inactivity may take ~30–50 seconds while the server wakes up.

## Tech Stack

- **Framework:** React 19, TypeScript (strict mode), Vite
- **Routing:** React Router v7 with `ProtectedRoute`, `RoleGuard` (`SuperAdmin`, `Admin`, `Faculty`, `Student`), and lazy-loaded feature modules
- **Server State:** TanStack Query v5 with query invalidation and normalized lookup maps (`departmentMap`, `courseMap`, `roleMap`)
- **Forms & Validation:** React Hook Form + Zod + backend `ApiErrorResponse.Details` field error mapper
- **UI & Styling:** Tailwind CSS v4, Radix UI accessible primitives, Lucide icons, Sonner toasts
- **Testing & Quality:** Vitest, Testing Library, ESLint, Prettier

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (defaults to `http://localhost:5287`):
   ```bash
   cp .env.example .env
   ```

3. **Start the dev server:**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:5173`.

## Backend Contract Handling

- **JWT Session Management (`ClockSkew = TimeSpan.Zero`):** Decodes `exp` from the JWT, displays a live countdown in the topbar, shows a proactive warning banner when `< 60s` remain, and cleanly redirects to `/login?reason=expired` on `401` (without redirect loops).
- **Role Hierarchy (`SuperAdmin` & `Admin`):** `SuperAdmin` has full access and is the only role allowed to view, create, edit, or delete `Admin` / `SuperAdmin` accounts.
- **Rate Limiting (`429 Too Many Requests`):** Login form renders a live countdown retry banner when the `5 req/min/IP` limiter triggers.
- **API Adapter Layer (`src/api/adapters/`):** Isolates backend payload/casing quirks (such as `POST /api/departments` expecting `{ name, code }` vs `PUT /api/departments/{id}` expecting `{ departmentCode, departmentName }`) so UI components only work with clean domain models.
- **Error Contract (`src/lib/error-mapper.ts`):** Parses both PascalCase and camelCase `ApiErrorResponse` (`Error`, `Status`, `Details`, `traceId`), maps `Details` directly onto React Hook Form field errors, highlights `409 Conflict` dependency errors, and logs errors to the Admin/Dev **Diagnostics Drawer** with copyable `traceId`.

## Extensibility for Upcoming ERP Modules

Navigation (`src/config/navigation.ts`) and feature folders (`src/features/`) are structured so **Subjects, Enrollments, Attendance, Exams & Marks, and Fees & Payments** can be added as new lazy-loaded feature modules without refactoring the core shell, auth layer, or table primitives. `DataTable` (`src/components/shared/data-table.tsx`) also accepts a `serverPagination` prop to swap seamlessly from client-side pagination to server-side pagination when backend endpoints add paging.

## Deployment (Vercel)

- SPA routing is handled by `vercel.json` (all routes rewrite to `/index.html`).
- Set `VITE_API_BASE_URL` in Vercel Environment Variables to your deployed backend URL (e.g. `https://collegeerp-api.onrender.com`).

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check and build production bundle
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run test` — Run Vitest unit tests
- `npm run lint` — Run ESLint
