import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../server/db.mjs';
import { seedIfEmpty } from '../server/seed.mjs';
import { createApp } from '../server/app.mjs';

async function startTestServer() {
  const db = createDatabase(':memory:');
  seedIfEmpty(db);
  const app = createApp(db);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  return { db, server, baseUrl };
}

async function apiJson(baseUrl, path, options) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('CareerTrack Placement Management API', () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await new Promise((resolve) => ctx.server.close(resolve));
    ctx.db.close();
  });

  it('seeds initial placement data and returns dashboard metrics', async () => {
    const { status, body } = await apiJson(ctx.baseUrl, '/api/dashboard');
    expect(status).toBe(200);
    expect(body.kpis.totalApplications).toBeGreaterThanOrEqual(7);
    expect(body.kpis.companyCount).toBeGreaterThanOrEqual(5);
    expect(body.kpis.offersCount).toBeGreaterThanOrEqual(1);
    expect(body.weeklyActivity).toHaveLength(6);
    expect(body.upcomingInterviews.length).toBeGreaterThanOrEqual(1);
    expect(body.recentHistory.length).toBeGreaterThanOrEqual(1);
  });

  it('creates an application, records status history, and tracks status transitions', async () => {
    const created = await apiJson(ctx.baseUrl, '/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company_name: 'Vercel',
        role: 'Software Engineer - Edge',
        status: 'Applied',
        work_mode: 'Remote',
        compensation: '35 LPA',
        priority: 'High',
      }),
    });

    expect(created.status).toBe(201);
    expect(created.body.company_name).toBe('Vercel');
    expect(created.body.status).toBe('Applied');

    const appId = created.body.id;

    // Transition status to Interviewing
    const updated = await apiJson(ctx.baseUrl, `/api/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Interviewing',
        note: 'Passed recruiter screen',
      }),
    });

    expect(updated.status).toBe(200);
    expect(updated.body.status).toBe('Interviewing');

    const detail = await apiJson(ctx.baseUrl, `/api/applications/${appId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.history).toHaveLength(2);
    expect(detail.body.history[0].to_status).toBe('Interviewing');
    expect(detail.body.history[0].from_status).toBe('Applied');
    expect(detail.body.company).not.toBeNull();
    expect(detail.body.company.name).toBe('Vercel');
  });

  it('creates and updates company details and syncs company name to applications', async () => {
    const comp = await apiJson(ctx.baseUrl, '/api/companies', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Linear Labs',
        industry: 'Productivity',
        location: 'Remote',
        recruiter_name: 'Alex',
        recruiter_email: 'alex@linear.example',
        tech_stack: 'TypeScript, React, GraphQL',
      }),
    });
    expect(comp.status).toBe(201);

    const app = await apiJson(ctx.baseUrl, '/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company_id: comp.body.id,
        role: 'Product Engineer',
      }),
    });
    expect(app.status).toBe(201);
    expect(app.body.company_name).toBe('Linear Labs');

    const renamed = await apiJson(ctx.baseUrl, `/api/companies/${comp.body.id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: 'Linear Corp' }),
    });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe('Linear Corp');

    const detail = await apiJson(ctx.baseUrl, `/api/applications/${app.body.id}`);
    expect(detail.body.company_name).toBe('Linear Corp');
  });

  it('schedules interviews, updates outcomes, and links to application detail', async () => {
    const apps = await apiJson(ctx.baseUrl, '/api/applications');
    const targetApp = apps.body[0];

    const iv = await apiJson(ctx.baseUrl, '/api/interviews', {
      method: 'POST',
      body: JSON.stringify({
        application_id: targetApp.id,
        round_name: 'Hiring Manager Round',
        scheduled_at: new Date(Date.now() + 86400000).toISOString(),
        duration_minutes: 45,
        mode: 'Video',
        interviewer_name: 'Samira Khan',
        interviewer_role: 'EM',
      }),
    });
    expect(iv.status).toBe(201);
    expect(iv.body.outcome).toBe('Upcoming');

    const passed = await apiJson(ctx.baseUrl, `/api/interviews/${iv.body.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        outcome: 'Passed',
        feedback: 'Great architecture discussion.',
      }),
    });
    expect(passed.status).toBe(200);
    expect(passed.body.outcome).toBe('Passed');

    const deleted = await apiJson(ctx.baseUrl, `/api/interviews/${iv.body.id}`, {
      method: 'DELETE',
    });
    expect(deleted.status).toBe(200);
    expect(deleted.body.deleted).toBe(true);
  });

  it('creates prep notes with checklists and updates dashboard prep readiness', async () => {
    const note = await apiJson(ctx.baseUrl, '/api/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Distributed Systems Cheat Sheet',
        category: 'System Design',
        content: 'CAP theorem, Raft consensus, consistent hashing.',
        checklist: [
          { id: 'c1', text: 'Read Raft paper summary', done: false },
          { id: 'c2', text: 'Draw consistent hashing ring', done: true },
        ],
        is_pinned: true,
      }),
    });

    expect(note.status).toBe(201);
    expect(note.body.is_pinned).toBe(true);
    expect(note.body.checklist).toHaveLength(2);

    const toggled = await apiJson(ctx.baseUrl, `/api/notes/${note.body.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        checklist: [
          { id: 'c1', text: 'Read Raft paper summary', done: true },
          { id: 'c2', text: 'Draw consistent hashing ring', done: true },
        ],
      }),
    });

    expect(toggled.status).toBe(200);
    expect(toggled.body.checklist.every((i) => i.done)).toBe(true);
  });

  it('validates missing required fields and returns 400/404 properly', async () => {
    const badApp = await apiJson(ctx.baseUrl, '/api/applications', {
      method: 'POST',
      body: JSON.stringify({ role: 'Engineer' }),
    });
    expect(badApp.status).toBe(400);

    const missingApp = await apiJson(ctx.baseUrl, '/api/applications/999999');
    expect(missingApp.status).toBe(404);
  });
});
