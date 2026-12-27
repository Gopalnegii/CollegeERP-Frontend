# CollegeERP Frontend

Production-grade **React 19 + TypeScript (strict)** frontend for the **CollegeERP** ASP.NET Core (`.NET 10`) backend.

## Tech Stack

- **Framework:** React 19, TypeScript (strict mode), Vite
- **Routing:** React Router v7 with `ProtectedRoute`, `RoleGuard`, and lazy-loaded feature modules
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
   Copy `.env.example` to `.env.local` (defaults to `https://localhost:7124`):
   ```bash
   cp .env.example .env.local
   ```

3. **Start the dev server:**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:5173`.

## Important: ASP.NET Core Backend CORS Configuration

Because the Vite dev server runs on `http://localhost:5173` while the `.NET 10` backend runs on `https://localhost:7124` (or `http://localhost:5287`), **the backend must enable CORS** for the Vite origin.

In `CollegeERP.API/Program.cs`, register and enable CORS before `app.UseAuthentication()`:

```csharp
// Before builder.Build():
builder.Services.AddCors(options =>
{
    options.AddPolicy("CollegeErpFrontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "https://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// After app.UseHttpsRedirection() and before app.UseAuthentication():
app.UseCors("CollegeErpFrontend");
```

> **Note on HTTPS dev certificates:** If using `https://localhost:7124`, ensure your `.NET` dev cert is trusted (`dotnet dev-certs https --trust`), or point `VITE_API_BASE_URL=http://localhost:5287` in `.env.local`.

> **Windows Path Note (`#` character):** Vite and Vitest cannot resolve ESM file URLs when any parent directory contains `#` (such as `G:\C#\...`). If you encounter module resolution errors when running `npm run dev` or `npm run build`, move `CollegeERP-Frontend` to a path without `#` (for example, `G:\Dotnet-Projects\CollegeERP-Frontend` or `C:\Projects\CollegeERP-Frontend`).

## Backend Contract Handling

- **Short-Lived JWTs (5 min, `ClockSkew = TimeSpan.Zero`):** Decodes `exp` from the JWT, displays a live countdown in the topbar, shows a proactive warning banner when `< 60s` remain, and cleanly redirects to `/login?reason=expired` on `401` (without redirect loops).
- **Rate Limiting (`429 Too Many Requests`):** Login form renders a live countdown retry banner when the `5 req/min/IP` limiter triggers.
- **API Adapter Layer (`src/api/adapters/`):** Isolates backend payload/casing quirks (such as `POST /api/departments` expecting `{ name, code }` vs `PUT /api/departments/{id}` expecting `{ departmentCode, departmentName }`) so UI components only work with clean domain models.
- **Error Contract (`src/lib/error-mapper.ts`):** Parses both PascalCase and camelCase `ApiErrorResponse` (`Error`, `Status`, `Details`, `traceId`), maps `Details` directly onto React Hook Form field errors, highlights `409 Conflict` dependency errors, and logs errors to the Admin/Dev **Diagnostics Drawer** with copyable `traceId`.

## Extensibility for Upcoming ERP Modules

Navigation (`src/config/navigation.ts`) and feature folders (`src/features/`) are structured so **Subjects, Enrollments, Attendance, Exams & Marks, and Fees & Payments** can be added as new lazy-loaded feature modules without refactoring the core shell, auth layer, or table primitives. `DataTable` (`src/components/shared/data-table.tsx`) also accepts a `serverPagination` prop to swap seamlessly from client-side pagination to server-side pagination when backend endpoints add paging.

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check and build production bundle
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run test` — Run Vitest unit tests
- `npm run lint` — Run ESLint
