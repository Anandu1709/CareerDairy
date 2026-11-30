Professional Journey Tracker: Implementation Plan
A single-user web app to capture work, learning and achievements, and turn them into an evidence-backed history for weekly, monthly, half-yearly and annual reviews.
Stack: Next.js, FastAPI, Neon PostgreSQL, Google sign-in. Scope: single user, no AI, no integrations in v1.
1. Changes from the original draft
1.  Policy check comes first. Confirm that Vercel, Railway/Render and Neon are approved for work data before writing code. If not, the hosting plan changes.
2.  Auth is built in Phase 2, not Phase 7. Retrofitting it later means touching every endpoint.
3.  Evidence link shape is fixed up front: [{ "label": "...", "url": "https://..." }].
4.  Reviews get a uniqueness constraint on review type and period start, so duplicates cannot be saved.
5.  Export is simplified for v1: CSV plus a print-friendly page that can be saved as PDF. Word and PDF generation can wait.
6.  Realistic schedule: 4 weeks part-time instead of 2-3.
2. Scope
In scope (v1.0)
• Individual work entries with optional project, category, skills, outcome and evidence links
• Quick Add and Detailed Add
• Chronological timeline with search and filters
• Dashboard with counts calculated from entries
• Weekly and monthly review records
• Half-yearly (Jan-Jun) and annual (Jan-Dec) appraisal views
• Basic export (CSV and printable summary)
• Responsive layout and installable PWA
• Secure single-account login
Out of scope: AI features, Drive or Calendar API integration, Jira/GitHub integration, multi-user access, manager/HR access.
3. Phase 0: Prerequisites (1-2 hours)
• Confirm hosting is approved by your company.
• Create the GitHub repository.
• Create a Neon project with separate dev and prod databases (or branches).
• Create a Google Cloud OAuth client (web application type).
• Decide the single allowed login email.
• Install Node 20+, Python 3.12+ and Git.
• Create recurring events in your company Google Calendar: weekly (Friday 4:00 PM IST), monthly (last working day, time to be decided), half-yearly (end of June), annual (end of December).
4. Architecture
Browser (Next.js on Vercel)
   | Google sign-in via Auth.js
   | sends a signed short-lived token with each API call
   v
FastAPI (Railway or Render)
   | verifies token, checks email == ALLOWED_EMAIL
   v
Neon PostgreSQL
Auth flow
• Auth.js handles Google login in the frontend and restricts sign-in to the allowed email.
• The frontend signs a short-lived JWT with a shared secret (AUTH_SECRET) for each API call, using a Next.js route handler.
• FastAPI verifies the token in one shared dependency applied to every /api route and rejects any email other than ALLOWED_EMAIL.
Layering
• Routes call services, services call repositories, repositories use SQLAlchemy models.
• Keep business logic out of routes so AI or integration services can be added later without rewrites.
Secrets
• The database URL, Google client secret and AUTH_SECRET live only in backend and server-side environment variables.
• The browser never receives the database URL.
5. Technology choices
Layer
Technology
Frontend
Next.js (App Router) + TypeScript
Styling and components
Tailwind CSS + shadcn/ui
Forms and validation (frontend)
React Hook Form + Zod
Data fetching
TanStack Query
Backend
Python 3.12 + FastAPI
Validation
Pydantic v2
ORM and migrations
SQLAlchemy 2 + Alembic
Database
Neon PostgreSQL
Authentication
Auth.js (Google provider) + JWT check in FastAPI
Testing
pytest (backend), Playwright (a few end-to-end flows)
Hosting
Vercel (frontend), Railway or Render (backend)
PostgreSQL is the source of truth. Google Sheets can be added later as an export target.
6. Data model
CREATE TABLE entries (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          VARCHAR(200) NOT NULL,
  description    TEXT,
  start_date     DATE NOT NULL,
  end_date       DATE,
  project        VARCHAR(150),
  category       VARCHAR(100),
  skills         TEXT[] NOT NULL DEFAULT '{}',
  outcome        TEXT,
  evidence_links JSONB NOT NULL DEFAULT '[]',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  search_vector  TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english',
      coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(outcome,''))
  ) STORED,
  CONSTRAINT chk_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_entries_start_date ON entries (start_date DESC);
CREATE INDEX idx_entries_project    ON entries (lower(project));
CREATE INDEX idx_entries_category   ON entries (lower(category));
CREATE INDEX idx_entries_skills     ON entries USING GIN (skills);
CREATE INDEX idx_entries_search     ON entries USING GIN (search_vector);

CREATE TABLE reviews (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_type  VARCHAR(20) NOT NULL CHECK (review_type IN ('weekly','monthly')),
  period_start DATE NOT NULL,
  period_end   DATE NOT NULL,
  summary      TEXT,
  challenges   TEXT,
  learnings    TEXT,
  next_steps   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (review_type, period_start),
  CHECK (period_end >= period_start)
);
Service-layer rules
• Trim project, category and skill values on write. Match them case-insensitively so "react" and "React" are treated as the same value, and reuse the existing spelling when one exists.
• Validate evidence links as https:// URLs with a label, maximum 10 per entry.
• Set updated_at on every update (service layer or trigger).
• Half-yearly and annual views are computed from entries and are not stored.
• Treat an entry with no end date as a single-day activity. An entry overlaps a period if it starts on or before the period end and ends on or after the period start.
7. API contract
All routes are under /api and require a valid token.
Method
Endpoint
Notes
POST
/entries
Only title and start_date required
GET
/entries
Filters: start_date, end_date, project, category, skill, q; sort=asc|desc; page, page_size
GET
/entries/{id}
404 if missing
PUT
/entries/{id}
Full replace
DELETE
/entries/{id}
Hard delete in v1 (confirm in UI)
GET
/dashboard
Totals, distinct projects and skills, last 5 entries, entries per month for last 12 months, review status
GET
/projects
Distinct project names with entry counts
GET
/categories
Distinct categories
GET
/skills
Distinct skills with counts
POST
/reviews
Create weekly or monthly review; 409 on duplicate period
GET
/reviews
Filter by review_type, date range
PUT
/reviews/{id}
Update a review
GET
/appraisal/summary
Params start_date, end_date: totals, entries grouped by project and category, top skills, outcomes, evidence count
GET
/export/entries.csv
Same filters as /entries
GET
/health
Unauthenticated health check for hosting
Conventions
• Errors use one shape: { "error": { "code": "...", "message": "..." } }.
• Dates are ISO YYYY-MM-DD. Timestamps are UTC.
• List responses return { items, total, page, page_size }.
• Example, half-yearly period: GET /api/entries?start_date=2026-01-01&end_date=2026-06-30.
8. Frontend design
Pages
Route
Purpose
/dashboard
Counts, recent activity, monthly chart, due reviews
/entries/new
Quick Add and Detailed Add
/entries/[id]
View and edit an entry
/timeline
Entries grouped by month with search and filters
/projects
Entries grouped by project
/reviews
Weekly and monthly review list and form
/appraisal
Period selector, summary, export
/login
Google sign-in
Add Entry (most important screen)
• Opens with only Title and Date visible, with Save focused for keyboard use.
• An "Add details" section expands to description, end date, project, category, skills, outcome and evidence links.
• Project, category and skills use autocomplete from previous entries.
• A "Save and add another" option supports catching up after a busy week.
• Add a floating quick-add button on mobile.
Timeline
• Grouped by month, newest first by default, toggle for oldest first.
• Project and category chips, evidence icon, edit and delete actions.
• Filters for date range, project, category and skill, plus text search.
Dashboard
• Total entries, distinct projects, distinct skills, entries this month.
• Last 5 entries, bar chart of entries per month, banner when a weekly or monthly review is due.
Appraisal
• Presets for Jan-Jun and Jan-Dec of a chosen year, plus custom range.
• Summary of totals, project breakdown, key outcomes and evidence links.
• Buttons for CSV download and a print-friendly view (browser Save as PDF).
9. Repository structure
professional-journey-tracker/
├── frontend/
│   ├── app/            (dashboard, entries, timeline, projects, reviews, appraisal, login)
│   ├── components/
│   ├── lib/            (api client, auth helpers)
│   ├── hooks/
│   └── types/
├── backend/
│   ├── app/
│   │   ├── api/routes/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── core/       (config, security, database)
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   └── requirements.txt
├── docs/               (architecture, schema, API)
├── .env.example
└── README.md
10. Implementation phases
Phase 1: Project setup (Days 1-2)
• Initialize the monorepo, Next.js app with Tailwind and shadcn/ui, and FastAPI app.
• Configure linting, formatting and a .env.example for both apps.
• Connect FastAPI to the Neon dev database and add /health.
Done when: both apps run locally and the backend reaches the database.
Phase 2: Database, backend and auth (Days 3-7)
• Implement SQLAlchemy models and the first Alembic migration.
• Build entries CRUD with validation, filtering, search and pagination.
• Add reviews endpoints with duplicate protection.
• Add the token verification dependency and the allowed-email check.
• Write tests for date validation, filters, overlap logic and auth rejection.
Done when: every endpoint works through the API docs page with a test token, and unauthenticated calls return 401.
Phase 3: Frontend foundation (Days 8-10)
• Set up Auth.js with Google login and the token-signing route handler.
• Build the layout, sidebar and mobile navigation.
• Build the API client and reusable form components.
Done when: you can sign in with the allowed account and no other.
Phase 4: Entry management (Days 11-15)
• Quick Add, Detailed Add, edit and delete with confirmation.
• Multiple evidence links with URL validation.
• Date ranges and autocomplete for project, category and skills.
Done when: you can add a quick entry in under 10 seconds on your phone.
Phase 5: Timeline and dashboard (Days 16-19)
• Timeline grouped by month with filters and search.
• Projects page and dashboard statistics endpoint and UI.
Done when: you can find any past entry by keyword, project or date range.
Phase 6: Reviews and appraisal (Days 20-23)
• Weekly and monthly review forms that show the period's entries alongside.
• Appraisal summary endpoint and page for Jan-Jun and Jan-Dec.
• CSV export and print-friendly view.
Done when: you can produce a half-yearly summary with evidence links in a few clicks.
Phase 7: Hardening and PWA (Days 24-26)
• Configure CORS to allow only the production frontend origin.
• Add rate limiting and security headers.
• Add PWA manifest, icons and install prompt.
• Test on phone and desktop, including slow connections.
Phase 8: Deployment (Days 27-28)
• Deploy the frontend to Vercel and the backend to Railway or Render.
• Point production at the prod Neon database and run migrations.
• Set production environment variables, domain and HTTPS, and update the Google OAuth redirect URIs.
• Run the full production checklist in section 13.
11. Review workflow
Review
Schedule
What happens
Weekly
Friday, 4:00 PM IST
Add missing entries, details and evidence; save a weekly review
Monthly
Last working day (time to be decided)
Review achievements, challenges, learnings; save a monthly review
Half-yearly
End of June
Open the Jan-Jun appraisal view and tidy entries
Annual
End of December
Open the Jan-Dec view and prepare the yearly summary
For v1, reminders are recurring events in your company Google Calendar. The dashboard also shows a banner when the current week or month has no saved review.
12. Security and operations
• Keep all credentials in environment variables and never commit them.
• Use authenticated API access even though the app is single-user.
• Restrict login to one Google account on both the frontend and backend.
• Do not store passwords, API keys, environment files or sensitive company data as entries or evidence.
• Store Drive links only, not copies of documents. Make sure the linked documents have appropriate sharing permissions.
• Keep separate dev and prod databases and credentials.
• Enable Neon backups and test a restore once before relying on the data.
• Add a monthly CSV export to your own storage as a second safety net.
• Check company policy on external hosting for work-related notes. If hosting is not approved, deploy in an approved company environment instead.
13. Testing and acceptance
Automated
• Backend unit tests for validation, filtering, search and overlap logic.
• API tests for authentication and duplicate reviews.
• Playwright flows: sign in, quick add, edit, delete, filter, export.
MVP acceptance checklist
• Open the app from laptop and phone.
• Log in securely, and confirm other accounts are rejected.
• Add an entry in a few seconds, and a detailed one when needed.
• Record single-day and date-range activities.
• Add optional project, category, skills and multiple evidence links.
• Edit and delete entries.
• Browse the full chronological journey and search and filter it.
• Save weekly and monthly reviews.
• View Jan-Jun and Jan-Dec records.
• Export CSV and a print-friendly appraisal summary.
• Confirm data persists after logging out and back in.
• Install the app on your phone home screen.
14. Schedule
Week
Target
Week 1
Setup, database, entries API, authentication
Week 2
Frontend foundation and entry management
Week 3
Timeline, dashboard, reviews and appraisal
Week 4
Hardening, PWA, deployment and acceptance testing
This assumes part-time work alongside regular responsibilities. It is an estimate, not a commitment.
15. Risks and mitigations
Risk
Mitigation
Company policy blocks external hosting
Check in Phase 0; fall back to an approved environment
Free hosting tiers sleep or have limits
Expect slow first requests; move to a low-cost plan if it becomes annoying
Inconsistent free-text projects and skills
Autocomplete plus case-insensitive matching; add a rename tool later if needed
Auth misconfiguration
Single dependency on all routes plus tests that confirm 401 and 403
You stop logging entries
Keep Quick Add minimal, add the mobile shortcut and the review reminders
Data loss
Neon backups, a tested restore and monthly CSV export
16. After v1
• Version 2: AI achievement writing, automatic categorization, AI appraisal drafts, Drive and Calendar integration, rename and merge tools for projects and skills.
• Version 3: Jira and GitHub imports.
• Later, if needed: normalized projects and skills tables, multi-user support, manager access.
17. Immediate next steps
1.  Confirm company policy on hosting.
2.  Create the repository, Neon databases and Google OAuth client.
3.  Approve this scope.
4.  Next deliverable: complete SQLAlchemy models, Alembic migration and Pydantic schemas, followed by the repository scaffold.