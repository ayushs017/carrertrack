# CareerTrack — Placement Management System

Full-stack Placement Management System built with React, TypeScript, Vite, Express, and Node's built-in SQLite (`node:sqlite`).

## Features

- **Placement Progress Dashboard**: KPI cards (total applications, active pipeline, upcoming interviews, offers received, prep readiness), interactive Placement Pipeline Funnel, 6-week activity trend chart, upcoming interviews, deadlines, and recent stage transitions.
- **Job Application Tracker**: Table & Kanban Board views, search & multi-filter (status, priority, work mode), inline stage transitions with automatic status history timeline, and a slide-over detail drawer.
- **Companies & Contacts Directory**: Manage company profiles, industry, location, HR/recruiter contact details, tech stack tags, and company research notes.
- **Interview Schedule & Rounds**: Track rounds (OA, Technical, System Design, HR), dates/times, meeting links/venues, interviewers, outcomes (`Upcoming`, `Passed`, `Failed`, `Rescheduled`, `Cancelled`), and post-round feedback.
- **Interview Preparation Hub**: Categorized prep notes (`DSA & Coding`, `System Design`, `Behavioral / HR`, `Company Research`, `Role-Specific`, `Questions to Ask`) linked to companies or applications, pinning, and interactive checklists.

## Scripts

```bash
npm run dev        # Start Express API (port 3001) + Vite dev server (port 5173)
npm run build      # Build frontend into dist/
npm start          # Serve API + built frontend from port 3001
npm test           # Run Vitest API & database integration tests
npm run typecheck  # TypeScript check
```
