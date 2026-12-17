import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  APPLICATION_STATUSES,
  INTERVIEW_MODES,
  INTERVIEW_OUTCOMES,
  NOTE_CATEGORIES,
  PRIORITIES,
  WORK_MODES,
} from './db.mjs';

function cleanStr(val, fallback = '') {
  return typeof val === 'string' ? val.trim() : fallback;
}

function parseChecklist(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapPrepNote(row) {
  return {
    ...row,
    is_pinned: Boolean(row.is_pinned),
    checklist: parseChecklist(row.checklist_json),
  };
}

export function createApp(db, options = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & Metadata
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'careertrack' });
  });

  app.get('/api/meta', (_req, res) => {
    res.json({
      statuses: APPLICATION_STATUSES,
      workModes: WORK_MODES,
      priorities: PRIORITIES,
      interviewModes: INTERVIEW_MODES,
      interviewOutcomes: INTERVIEW_OUTCOMES,
      noteCategories: NOTE_CATEGORIES,
    });
  });

  // Dashboard Summary & Analytics
  app.get('/api/dashboard', (_req, res) => {
    const applications = db
      .prepare('SELECT * FROM applications ORDER BY updated_at DESC')
      .all();

    const interviews = db
      .prepare(`
        SELECT i.*, a.company_name, a.role, a.status AS application_status
        FROM interviews i
        JOIN applications a ON a.id = i.application_id
        ORDER BY i.scheduled_at ASC
      `)
      .all();

    const prepNotes = db
      .prepare('SELECT * FROM prep_notes')
      .all()
      .map(mapPrepNote);

    const recentHistory = db
      .prepare(`
        SELECT h.*, a.company_name, a.role
        FROM status_history h
        JOIN applications a ON a.id = h.application_id
        ORDER BY h.changed_at DESC, h.id DESC
        LIMIT 10
      `)
      .all();

    const statusCounts = {};
    for (const s of APPLICATION_STATUSES) statusCounts[s] = 0;
    for (const a of applications) {
      statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
    }

    const totalApplications = applications.length;
    const submittedCount = applications.filter((a) => a.status !== 'Wishlist').length;
    const activeCount = applications.filter((a) =>
      ['Applied', 'Assessment', 'Interviewing'].includes(a.status)
    ).length;
    const offersCount = (statusCounts['Offer'] || 0) + (statusCounts['Accepted'] || 0);
    const interviewStageReached = applications.filter((a) =>
      ['Interviewing', 'Offer', 'Accepted'].includes(a.status)
    ).length;
    const responseRate =
      submittedCount > 0
        ? Math.round(
            (applications.filter((a) => !['Wishlist', 'Applied'].includes(a.status)).length /
              submittedCount) *
              100
          )
        : 0;
    const interviewRate =
      submittedCount > 0 ? Math.round((interviewStageReached / submittedCount) * 100) : 0;

    const nowIso = new Date().toISOString();
    const upcomingInterviews = interviews.filter(
      (i) => i.outcome === 'Upcoming' || (i.outcome === 'Rescheduled' && i.scheduled_at >= nowIso)
    );

    const upcomingDeadlines = applications
      .filter(
        (a) =>
          a.deadline &&
          !['Offer', 'Accepted', 'Rejected', 'Withdrawn'].includes(a.status)
      )
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 6);

    // Weekly application activity over last 6 weeks
    const weeklyActivity = [];
    const today = new Date();
    for (let w = 5; w >= 0; w--) {
      const start = new Date(today);
      start.setDate(today.getDate() - w * 7 - 6);
      start.setHours(0, 0, 0, 0);
      const end = new Date(today);
      end.setDate(today.getDate() - w * 7);
      end.setHours(23, 59, 59, 999);

      const startStr = start.toISOString().slice(0, 10);
      const endStr = end.toISOString().slice(0, 10);
      const appsInWeek = applications.filter((a) => {
        const refDate = a.applied_date || a.created_at.slice(0, 10);
        return refDate >= startStr && refDate <= endStr;
      }).length;

      const interviewsInWeek = interviews.filter((i) => {
        const refDate = i.scheduled_at.slice(0, 10);
        return refDate >= startStr && refDate <= endStr;
      }).length;

      const label = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      weeklyActivity.push({
        label,
        applications: appsInWeek,
        interviews: interviewsInWeek,
      });
    }

    // Prep readiness across checklists
    let totalTasks = 0;
    let completedTasks = 0;
    for (const note of prepNotes) {
      for (const item of note.checklist) {
        totalTasks += 1;
        if (item.done) completedTasks += 1;
      }
    }

    const companyCount = db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;

    res.json({
      kpis: {
        totalApplications,
        submittedCount,
        activeCount,
        offersCount,
        upcomingInterviewsCount: upcomingInterviews.length,
        responseRate,
        interviewRate,
        companyCount,
        prepNotesCount: prepNotes.length,
        prepCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        completedPrepTasks: completedTasks,
        totalPrepTasks: totalTasks,
      },
      statusCounts,
      weeklyActivity,
      upcomingInterviews: upcomingInterviews.slice(0, 6),
      upcomingDeadlines,
      recentHistory,
    });
  });

  // Companies CRUD
  app.get('/api/companies', (req, res) => {
    const q = cleanStr(req.query.q).toLowerCase();
    const rows = db
      .prepare(`
        SELECT c.*,
          (SELECT COUNT(*) FROM applications a WHERE a.company_id = c.id) AS application_count,
          (SELECT COUNT(*) FROM prep_notes n WHERE n.company_id = c.id) AS note_count
        FROM companies c
        ORDER BY c.name COLLATE NOCASE ASC
      `)
      .all();

    const filtered = q
      ? rows.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.industry.toLowerCase().includes(q) ||
            r.tech_stack.toLowerCase().includes(q) ||
            r.location.toLowerCase().includes(q)
        )
      : rows;

    res.json(filtered);
  });

  app.post('/api/companies', (req, res) => {
    const name = cleanStr(req.body?.name);
    if (!name) {
      return res.status(400).json({ error: 'Company name is required.' });
    }
    const now = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO companies (
          name, industry, website, location, recruiter_name, recruiter_email, tech_stack, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        name,
        cleanStr(req.body?.industry),
        cleanStr(req.body?.website),
        cleanStr(req.body?.location),
        cleanStr(req.body?.recruiter_name),
        cleanStr(req.body?.recruiter_email),
        cleanStr(req.body?.tech_stack),
        cleanStr(req.body?.notes),
        now,
        now
      );

    const created = db
      .prepare('SELECT *, 0 AS application_count, 0 AS note_count FROM companies WHERE id = ?')
      .get(info.lastInsertRowid);
    res.status(201).json(created);
  });

  app.put('/api/companies/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Company not found.' });

    const name = cleanStr(req.body?.name, existing.name);
    if (!name) return res.status(400).json({ error: 'Company name is required.' });

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE companies SET
        name = ?, industry = ?, website = ?, location = ?,
        recruiter_name = ?, recruiter_email = ?, tech_stack = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name,
      req.body?.industry !== undefined ? cleanStr(req.body.industry) : existing.industry,
      req.body?.website !== undefined ? cleanStr(req.body.website) : existing.website,
      req.body?.location !== undefined ? cleanStr(req.body.location) : existing.location,
      req.body?.recruiter_name !== undefined ? cleanStr(req.body.recruiter_name) : existing.recruiter_name,
      req.body?.recruiter_email !== undefined ? cleanStr(req.body.recruiter_email) : existing.recruiter_email,
      req.body?.tech_stack !== undefined ? cleanStr(req.body.tech_stack) : existing.tech_stack,
      req.body?.notes !== undefined ? cleanStr(req.body.notes) : existing.notes,
      now,
      id
    );

    // Keep linked applications company_name synced when company renamed
    if (name !== existing.name) {
      db.prepare('UPDATE applications SET company_name = ? WHERE company_id = ?').run(name, id);
    }

    const updated = db
      .prepare(`
        SELECT c.*,
          (SELECT COUNT(*) FROM applications a WHERE a.company_id = c.id) AS application_count,
          (SELECT COUNT(*) FROM prep_notes n WHERE n.company_id = c.id) AS note_count
        FROM companies c WHERE c.id = ?
      `)
      .get(id);
    res.json(updated);
  });

  app.delete('/api/companies/:id', (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM companies WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Company not found.' });
    res.json({ deleted: true, id });
  });

  // Applications CRUD
  app.get('/api/applications', (req, res) => {
    const q = cleanStr(req.query.q).toLowerCase();
    const status = cleanStr(req.query.status);
    const priority = cleanStr(req.query.priority);
    const workMode = cleanStr(req.query.work_mode);

    const rows = db
      .prepare(`
        SELECT a.*,
          (SELECT COUNT(*) FROM interviews i WHERE i.application_id = a.id) AS interview_count,
          (SELECT MIN(i.scheduled_at) FROM interviews i WHERE i.application_id = a.id AND i.outcome = 'Upcoming') AS next_interview_at,
          (SELECT COUNT(*) FROM prep_notes n WHERE n.application_id = a.id) AS note_count
        FROM applications a
        ORDER BY a.updated_at DESC, a.id DESC
      `)
      .all();

    const filtered = rows.filter((r) => {
      if (status && status !== 'All' && r.status !== status) return false;
      if (priority && priority !== 'All' && r.priority !== priority) return false;
      if (workMode && workMode !== 'All' && r.work_mode !== workMode) return false;
      if (q) {
        const hay = `${r.company_name} ${r.role} ${r.location} ${r.source} ${r.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json(filtered);
  });

  app.get('/api/applications/:id', (req, res) => {
    const id = Number(req.params.id);
    const application = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
    if (!application) return res.status(404).json({ error: 'Application not found.' });

    const company = application.company_id
      ? db.prepare('SELECT * FROM companies WHERE id = ?').get(application.company_id) || null
      : null;

    const interviews = db
      .prepare('SELECT * FROM interviews WHERE application_id = ? ORDER BY scheduled_at ASC')
      .all(id);

    const history = db
      .prepare('SELECT * FROM status_history WHERE application_id = ? ORDER BY changed_at DESC, id DESC')
      .all(id);

    const prepNotes = db
      .prepare(`
        SELECT * FROM prep_notes
        WHERE application_id = ? OR (? IS NOT NULL AND company_id = ? AND application_id IS NULL)
        ORDER BY is_pinned DESC, updated_at DESC
      `)
      .all(id, application.company_id, application.company_id)
      .map(mapPrepNote);

    res.json({
      ...application,
      company,
      interviews,
      history,
      prepNotes,
    });
  });

  app.post('/api/applications', (req, res) => {
    const role = cleanStr(req.body?.role);
    let companyId = req.body?.company_id ? Number(req.body.company_id) : null;
    let companyName = cleanStr(req.body?.company_name);

    if (companyId) {
      const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(companyId);
      if (!company) return res.status(400).json({ error: 'Referenced company does not exist.' });
      companyName = company.name;
    } else if (companyName) {
      const existingCompany = db
        .prepare('SELECT * FROM companies WHERE LOWER(name) = LOWER(?)')
        .get(companyName);
      if (existingCompany) {
        companyId = existingCompany.id;
        companyName = existingCompany.name;
      } else {
        const now = new Date().toISOString();
        companyId = db
          .prepare('INSERT INTO companies (name, location, created_at, updated_at) VALUES (?, ?, ?, ?)')
          .run(companyName, cleanStr(req.body?.location), now, now).lastInsertRowid;
      }
    }

    if (!companyName || !role) {
      return res.status(400).json({ error: 'Company name and role are required.' });
    }

    const status = APPLICATION_STATUSES.includes(req.body?.status) ? req.body.status : 'Applied';
    const workMode = WORK_MODES.includes(req.body?.work_mode) ? req.body.work_mode : 'Hybrid';
    const priority = PRIORITIES.includes(req.body?.priority) ? req.body.priority : 'Medium';
    const now = new Date().toISOString();
    const appliedDate =
      req.body?.applied_date !== undefined
        ? cleanStr(req.body.applied_date)
        : status === 'Wishlist'
          ? ''
          : now.slice(0, 10);

    const info = db
      .prepare(`
        INSERT INTO applications (
          company_id, company_name, role, status, work_mode, location, compensation,
          job_url, source, priority, applied_date, deadline, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        companyId,
        companyName,
        role,
        status,
        workMode,
        cleanStr(req.body?.location),
        cleanStr(req.body?.compensation),
        cleanStr(req.body?.job_url),
        cleanStr(req.body?.source, 'Campus Placement'),
        priority,
        appliedDate,
        cleanStr(req.body?.deadline),
        cleanStr(req.body?.notes),
        now,
        now
      );

    db.prepare(`
      INSERT INTO status_history (application_id, from_status, to_status, note, changed_at)
      VALUES (?, NULL, ?, ?, ?)
    `).run(info.lastInsertRowid, status, cleanStr(req.body?.status_note, 'Application created'), now);

    const created = db
      .prepare(`
        SELECT a.*, 0 AS interview_count, NULL AS next_interview_at, 0 AS note_count
        FROM applications a WHERE a.id = ?
      `)
      .get(info.lastInsertRowid);

    res.status(201).json(created);
  });

  app.put('/api/applications/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Application not found.' });

    const role = req.body?.role !== undefined ? cleanStr(req.body.role) : existing.role;
    let companyId = existing.company_id;
    let companyName = existing.company_name;

    if (req.body?.company_id !== undefined) {
      if (req.body.company_id === null || req.body.company_id === '') {
        companyId = null;
      } else {
        const comp = db.prepare('SELECT * FROM companies WHERE id = ?').get(Number(req.body.company_id));
        if (!comp) return res.status(400).json({ error: 'Referenced company not found.' });
        companyId = comp.id;
        companyName = comp.name;
      }
    }
    if (req.body?.company_name !== undefined && cleanStr(req.body.company_name)) {
      companyName = cleanStr(req.body.company_name);
    }

    if (!role || !companyName) {
      return res.status(400).json({ error: 'Company name and role are required.' });
    }

    const nextStatus = req.body?.status !== undefined ? req.body.status : existing.status;
    if (!APPLICATION_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid application status.' });
    }

    const nextWorkMode =
      req.body?.work_mode !== undefined && WORK_MODES.includes(req.body.work_mode)
        ? req.body.work_mode
        : existing.work_mode;

    const nextPriority =
      req.body?.priority !== undefined && PRIORITIES.includes(req.body.priority)
        ? req.body.priority
        : existing.priority;

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE applications SET
        company_id = ?, company_name = ?, role = ?, status = ?, work_mode = ?,
        location = ?, compensation = ?, job_url = ?, source = ?, priority = ?,
        applied_date = ?, deadline = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      companyId,
      companyName,
      role,
      nextStatus,
      nextWorkMode,
      req.body?.location !== undefined ? cleanStr(req.body.location) : existing.location,
      req.body?.compensation !== undefined ? cleanStr(req.body.compensation) : existing.compensation,
      req.body?.job_url !== undefined ? cleanStr(req.body.job_url) : existing.job_url,
      req.body?.source !== undefined ? cleanStr(req.body.source) : existing.source,
      nextPriority,
      req.body?.applied_date !== undefined ? cleanStr(req.body.applied_date) : existing.applied_date,
      req.body?.deadline !== undefined ? cleanStr(req.body.deadline) : existing.deadline,
      req.body?.notes !== undefined ? cleanStr(req.body.notes) : existing.notes,
      now,
      id
    );

    if (nextStatus !== existing.status) {
      db.prepare(`
        INSERT INTO status_history (application_id, from_status, to_status, note, changed_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        id,
        existing.status,
        nextStatus,
        cleanStr(req.body?.status_note, `Moved from ${existing.status} to ${nextStatus}`),
        now
      );
    }

    const updated = db
      .prepare(`
        SELECT a.*,
          (SELECT COUNT(*) FROM interviews i WHERE i.application_id = a.id) AS interview_count,
          (SELECT MIN(i.scheduled_at) FROM interviews i WHERE i.application_id = a.id AND i.outcome = 'Upcoming') AS next_interview_at,
          (SELECT COUNT(*) FROM prep_notes n WHERE n.application_id = a.id) AS note_count
        FROM applications a WHERE a.id = ?
      `)
      .get(id);

    res.json(updated);
  });

  app.patch('/api/applications/:id/status', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Application not found.' });

    const nextStatus = req.body?.status;
    if (!APPLICATION_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid application status.' });
    }

    const now = new Date().toISOString();
    const appliedDate =
      !existing.applied_date && nextStatus !== 'Wishlist' ? now.slice(0, 10) : existing.applied_date;

    db.prepare('UPDATE applications SET status = ?, applied_date = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      appliedDate,
      now,
      id
    );

    if (nextStatus !== existing.status) {
      db.prepare(`
        INSERT INTO status_history (application_id, from_status, to_status, note, changed_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        id,
        existing.status,
        nextStatus,
        cleanStr(req.body?.note, `Status updated to ${nextStatus}`),
        now
      );
    }

    const updated = db
      .prepare(`
        SELECT a.*,
          (SELECT COUNT(*) FROM interviews i WHERE i.application_id = a.id) AS interview_count,
          (SELECT MIN(i.scheduled_at) FROM interviews i WHERE i.application_id = a.id AND i.outcome = 'Upcoming') AS next_interview_at,
          (SELECT COUNT(*) FROM prep_notes n WHERE n.application_id = a.id) AS note_count
        FROM applications a WHERE a.id = ?
      `)
      .get(id);

    res.json(updated);
  });

  app.delete('/api/applications/:id', (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM applications WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Application not found.' });
    res.json({ deleted: true, id });
  });

  // Interviews CRUD
  app.get('/api/interviews', (req, res) => {
    const outcome = cleanStr(req.query.outcome);
    const applicationId = req.query.application_id ? Number(req.query.application_id) : null;

    const rows = db
      .prepare(`
        SELECT i.*, a.company_name, a.role, a.status AS application_status
        FROM interviews i
        JOIN applications a ON a.id = i.application_id
        ORDER BY i.scheduled_at ASC
      `)
      .all();

    const filtered = rows.filter((r) => {
      if (outcome && outcome !== 'All' && r.outcome !== outcome) return false;
      if (applicationId && r.application_id !== applicationId) return false;
      return true;
    });

    res.json(filtered);
  });

  app.post('/api/interviews', (req, res) => {
    const applicationId = Number(req.body?.application_id);
    const roundName = cleanStr(req.body?.round_name);
    const scheduledAt = cleanStr(req.body?.scheduled_at);

    if (!applicationId || !roundName || !scheduledAt) {
      return res
        .status(400)
        .json({ error: 'Application, round name, and scheduled date/time are required.' });
    }

    const appRow = db.prepare('SELECT * FROM applications WHERE id = ?').get(applicationId);
    if (!appRow) return res.status(404).json({ error: 'Application not found.' });

    const mode = INTERVIEW_MODES.includes(req.body?.mode) ? req.body.mode : 'Video';
    const outcome = INTERVIEW_OUTCOMES.includes(req.body?.outcome) ? req.body.outcome : 'Upcoming';
    const duration = Number(req.body?.duration_minutes) > 0 ? Number(req.body.duration_minutes) : 45;
    const now = new Date().toISOString();

    const info = db
      .prepare(`
        INSERT INTO interviews (
          application_id, round_name, scheduled_at, duration_minutes, mode,
          location_or_link, interviewer_name, interviewer_role, outcome, feedback, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        applicationId,
        roundName,
        scheduledAt,
        duration,
        mode,
        cleanStr(req.body?.location_or_link),
        cleanStr(req.body?.interviewer_name),
        cleanStr(req.body?.interviewer_role),
        outcome,
        cleanStr(req.body?.feedback),
        now,
        now
      );

    // If application was still Wishlist/Applied and an interview is scheduled, bump updated_at
    db.prepare('UPDATE applications SET updated_at = ? WHERE id = ?').run(now, applicationId);

    const created = db
      .prepare(`
        SELECT i.*, a.company_name, a.role, a.status AS application_status
        FROM interviews i
        JOIN applications a ON a.id = i.application_id
        WHERE i.id = ?
      `)
      .get(info.lastInsertRowid);

    res.status(201).json(created);
  });

  app.put('/api/interviews/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM interviews WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Interview not found.' });

    const roundName =
      req.body?.round_name !== undefined ? cleanStr(req.body.round_name) : existing.round_name;
    const scheduledAt =
      req.body?.scheduled_at !== undefined ? cleanStr(req.body.scheduled_at) : existing.scheduled_at;
    if (!roundName || !scheduledAt) {
      return res.status(400).json({ error: 'Round name and scheduled date/time are required.' });
    }

    const mode =
      req.body?.mode !== undefined && INTERVIEW_MODES.includes(req.body.mode)
        ? req.body.mode
        : existing.mode;
    const outcome =
      req.body?.outcome !== undefined && INTERVIEW_OUTCOMES.includes(req.body.outcome)
        ? req.body.outcome
        : existing.outcome;
    const duration =
      req.body?.duration_minutes !== undefined && Number(req.body.duration_minutes) > 0
        ? Number(req.body.duration_minutes)
        : existing.duration_minutes;

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE interviews SET
        round_name = ?, scheduled_at = ?, duration_minutes = ?, mode = ?,
        location_or_link = ?, interviewer_name = ?, interviewer_role = ?,
        outcome = ?, feedback = ?, updated_at = ?
      WHERE id = ?
    `).run(
      roundName,
      scheduledAt,
      duration,
      mode,
      req.body?.location_or_link !== undefined
        ? cleanStr(req.body.location_or_link)
        : existing.location_or_link,
      req.body?.interviewer_name !== undefined
        ? cleanStr(req.body.interviewer_name)
        : existing.interviewer_name,
      req.body?.interviewer_role !== undefined
        ? cleanStr(req.body.interviewer_role)
        : existing.interviewer_role,
      outcome,
      req.body?.feedback !== undefined ? cleanStr(req.body.feedback) : existing.feedback,
      now,
      id
    );

    const updated = db
      .prepare(`
        SELECT i.*, a.company_name, a.role, a.status AS application_status
        FROM interviews i
        JOIN applications a ON a.id = i.application_id
        WHERE i.id = ?
      `)
      .get(id);

    res.json(updated);
  });

  app.delete('/api/interviews/:id', (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM interviews WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Interview not found.' });
    res.json({ deleted: true, id });
  });

  // Preparation Notes CRUD
  app.get('/api/notes', (req, res) => {
    const q = cleanStr(req.query.q).toLowerCase();
    const category = cleanStr(req.query.category);
    const companyId = req.query.company_id ? Number(req.query.company_id) : null;
    const applicationId = req.query.application_id ? Number(req.query.application_id) : null;

    const rows = db
      .prepare(`
        SELECT n.*, c.name AS company_name, a.role AS application_role
        FROM prep_notes n
        LEFT JOIN companies c ON c.id = n.company_id
        LEFT JOIN applications a ON a.id = n.application_id
        ORDER BY n.is_pinned DESC, n.updated_at DESC
      `)
      .all()
      .map(mapPrepNote);

    const filtered = rows.filter((n) => {
      if (category && category !== 'All' && n.category !== category) return false;
      if (companyId && n.company_id !== companyId) return false;
      if (applicationId && n.application_id !== applicationId) return false;
      if (q) {
        const hay = `${n.title} ${n.content} ${n.category} ${n.company_name || ''} ${n.application_role || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json(filtered);
  });

  app.post('/api/notes', (req, res) => {
    const title = cleanStr(req.body?.title);
    if (!title) return res.status(400).json({ error: 'Note title is required.' });

    const category = NOTE_CATEGORIES.includes(req.body?.category)
      ? req.body.category
      : 'Company Research';
    const companyId = req.body?.company_id ? Number(req.body.company_id) : null;
    const applicationId = req.body?.application_id ? Number(req.body.application_id) : null;
    const checklist = parseChecklist(req.body?.checklist);
    const isPinned = req.body?.is_pinned ? 1 : 0;
    const now = new Date().toISOString();

    const info = db
      .prepare(`
        INSERT INTO prep_notes (
          title, category, company_id, application_id, content, checklist_json, is_pinned, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        title,
        category,
        companyId,
        applicationId,
        cleanStr(req.body?.content),
        JSON.stringify(checklist),
        isPinned,
        now,
        now
      );

    const created = db
      .prepare(`
        SELECT n.*, c.name AS company_name, a.role AS application_role
        FROM prep_notes n
        LEFT JOIN companies c ON c.id = n.company_id
        LEFT JOIN applications a ON a.id = n.application_id
        WHERE n.id = ?
      `)
      .get(info.lastInsertRowid);

    res.status(201).json(mapPrepNote(created));
  });

  app.put('/api/notes/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM prep_notes WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Prep note not found.' });

    const title = req.body?.title !== undefined ? cleanStr(req.body.title) : existing.title;
    if (!title) return res.status(400).json({ error: 'Note title is required.' });

    const category =
      req.body?.category !== undefined && NOTE_CATEGORIES.includes(req.body.category)
        ? req.body.category
        : existing.category;

    const companyId =
      req.body?.company_id !== undefined
        ? req.body.company_id
          ? Number(req.body.company_id)
          : null
        : existing.company_id;

    const applicationId =
      req.body?.application_id !== undefined
        ? req.body.application_id
          ? Number(req.body.application_id)
          : null
        : existing.application_id;

    const checklistJson =
      req.body?.checklist !== undefined
        ? JSON.stringify(parseChecklist(req.body.checklist))
        : existing.checklist_json;

    const isPinned =
      req.body?.is_pinned !== undefined ? (req.body.is_pinned ? 1 : 0) : existing.is_pinned;

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE prep_notes SET
        title = ?, category = ?, company_id = ?, application_id = ?,
        content = ?, checklist_json = ?, is_pinned = ?, updated_at = ?
      WHERE id = ?
    `).run(
      title,
      category,
      companyId,
      applicationId,
      req.body?.content !== undefined ? cleanStr(req.body.content) : existing.content,
      checklistJson,
      isPinned,
      now,
      id
    );

    const updated = db
      .prepare(`
        SELECT n.*, c.name AS company_name, a.role AS application_role
        FROM prep_notes n
        LEFT JOIN companies c ON c.id = n.company_id
        LEFT JOIN applications a ON a.id = n.application_id
        WHERE n.id = ?
      `)
      .get(id);

    res.json(mapPrepNote(updated));
  });

  app.delete('/api/notes/:id', (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM prep_notes WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Prep note not found.' });
    res.json({ deleted: true, id });
  });

  // Serve built frontend in production if distDir provided
  if (options.distDir && fs.existsSync(options.distDir)) {
    app.use(express.static(options.distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(options.distDir, 'index.html'));
    });
  }

  return app;
}
