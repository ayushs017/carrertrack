import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  INTERVIEW_MODES,
  INTERVIEW_OUTCOMES,
  NOTE_CATEGORIES,
  PRIORITIES,
  WORK_MODES,
  type Application,
  type ChecklistItem,
  type Company,
  type Interview,
  type PrepNote,
} from '../types';
import { toLocalDateTimeInput } from '../utils';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, onClose, children }: ModalShellProps) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* Application Modal */
interface ApplicationModalProps {
  initial?: Partial<Application> | null;
  companies: Company[];
  onClose: () => void;
  onSave: (payload: Partial<Application>) => Promise<void>;
}

export function ApplicationModal({
  initial,
  companies,
  onClose,
  onSave,
}: ApplicationModalProps) {
  const [companyId, setCompanyId] = useState<string>(
    initial?.company_id ? String(initial.company_id) : ''
  );
  const [companyName, setCompanyName] = useState(initial?.company_name || '');
  const [role, setRole] = useState(initial?.role || '');
  const [status, setStatus] = useState(initial?.status || 'Applied');
  const [workMode, setWorkMode] = useState(initial?.work_mode || 'Hybrid');
  const [location, setLocation] = useState(initial?.location || '');
  const [compensation, setCompensation] = useState(initial?.compensation || '');
  const [jobUrl, setJobUrl] = useState(initial?.job_url || '');
  const [source, setSource] = useState(initial?.source || 'Campus Placement');
  const [priority, setPriority] = useState(initial?.priority || 'Medium');
  const [appliedDate, setAppliedDate] = useState(
    initial?.applied_date ?? new Date().toISOString().slice(0, 10)
  );
  const [deadline, setDeadline] = useState(initial?.deadline || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCompanySelect = (val: string) => {
    setCompanyId(val);
    if (val) {
      const found = companies.find((c) => String(c.id) === val);
      if (found) {
        setCompanyName(found.name);
        if (!location && found.location) setLocation(found.location);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !role.trim()) {
      setError('Company name and role are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        company_id: companyId ? Number(companyId) : null,
        company_name: companyName.trim(),
        role: role.trim(),
        status,
        work_mode: workMode,
        location: location.trim(),
        compensation: compensation.trim(),
        job_url: jobUrl.trim(),
        source: source.trim(),
        priority,
        applied_date: appliedDate,
        deadline,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={initial?.id ? 'Edit Job Application' : 'Add Job Application'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="modal-body">
          {error && (
            <div
              style={{
                background: '#fef2f2',
                color: '#b91c1c',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Select Existing Company</label>
              <select
                className="select"
                value={companyId}
                onChange={(e) => handleCompanySelect(e.target.value)}
              >
                <option value="">-- New or Custom Company --</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Company Name *</label>
              <input
                className="input"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  if (companyId) setCompanyId('');
                }}
                placeholder="e.g. Razorpay"
                required
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Role / Position *</label>
              <input
                className="input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Software Engineer I (Backend)"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Status</label>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as Application['status'])}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Priority</label>
              <select
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Application['priority'])}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Work Mode</label>
              <select
                className="select"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as Application['work_mode'])}
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Location</label>
              <input
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Remote"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Compensation / CTC</label>
              <input
                className="input"
                value={compensation}
                onChange={(e) => setCompensation(e.target.value)}
                placeholder="e.g. 24 LPA or $120k"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Source / Referral</label>
              <input
                className="input"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Campus Placement, LinkedIn, Referral..."
              />
            </div>

            <div className="form-field">
              <label className="form-label">Applied Date</label>
              <input
                type="date"
                className="input"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Deadline</label>
              <input
                type="date"
                className="input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Job Posting URL</label>
              <input
                className="input"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Application Notes</label>
              <textarea
                className="textarea"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key requirements, referral context, or next steps..."
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : initial?.id ? 'Save Changes' : 'Create Application'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* Company Modal */
interface CompanyModalProps {
  initial?: Partial<Company> | null;
  onClose: () => void;
  onSave: (payload: Partial<Company>) => Promise<void>;
}

export function CompanyModal({ initial, onClose, onSave }: CompanyModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [industry, setIndustry] = useState(initial?.industry || '');
  const [website, setWebsite] = useState(initial?.website || '');
  const [location, setLocation] = useState(initial?.location || '');
  const [recruiterName, setRecruiterName] = useState(initial?.recruiter_name || '');
  const [recruiterEmail, setRecruiterEmail] = useState(initial?.recruiter_email || '');
  const [techStack, setTechStack] = useState(initial?.tech_stack || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Company name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        industry: industry.trim(),
        website: website.trim(),
        location: location.trim(),
        recruiter_name: recruiterName.trim(),
        recruiter_email: recruiterEmail.trim(),
        tech_stack: techStack.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save company.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={initial?.id ? 'Edit Company' : 'Add Company'} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="modal-body">
          {error && (
            <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '10px 12px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
              {error}
            </div>
          )}
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Company Name *</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Stripe"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Industry</label>
              <input
                className="input"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. FinTech, SaaS, Cloud"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Location / HQ</label>
              <input
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru, India"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Website</label>
              <input
                className="input"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="form-field">
              <label className="form-label">Recruiter / HR Name</label>
              <input
                className="input"
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Recruiter Email</label>
              <input
                type="email"
                className="input"
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                placeholder="recruiter@company.com"
              />
            </div>
            <div className="form-field full">
              <label className="form-label">Tech Stack (comma-separated)</label>
              <input
                className="input"
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="Go, TypeScript, React, PostgreSQL"
              />
            </div>
            <div className="form-field full">
              <label className="form-label">Company Research & Culture Notes</label>
              <textarea
                className="textarea"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Products, interview focus areas, engineering blog highlights..."
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : initial?.id ? 'Save Changes' : 'Add Company'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* Interview Modal */
interface InterviewModalProps {
  initial?: Partial<Interview> | null;
  applications: Application[];
  onClose: () => void;
  onSave: (payload: Partial<Interview>) => Promise<void>;
}

export function InterviewModal({
  initial,
  applications,
  onClose,
  onSave,
}: InterviewModalProps) {
  const [applicationId, setApplicationId] = useState<string>(
    initial?.application_id
      ? String(initial.application_id)
      : applications[0]
        ? String(applications[0].id)
        : ''
  );
  const [roundName, setRoundName] = useState(initial?.round_name || '');
  const [scheduledAt, setScheduledAt] = useState(toLocalDateTimeInput(initial?.scheduled_at));
  const [durationMinutes, setDurationMinutes] = useState(
    String(initial?.duration_minutes || 60)
  );
  const [mode, setMode] = useState(initial?.mode || 'Video');
  const [outcome, setOutcome] = useState(initial?.outcome || 'Upcoming');
  const [locationOrLink, setLocationOrLink] = useState(initial?.location_or_link || '');
  const [interviewerName, setInterviewerName] = useState(initial?.interviewer_name || '');
  const [interviewerRole, setInterviewerRole] = useState(initial?.interviewer_role || '');
  const [feedback, setFeedback] = useState(initial?.feedback || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applicationId || !roundName.trim() || !scheduledAt) {
      setError('Application, round name, and date/time are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const isoDate = new Date(scheduledAt).toISOString();
      await onSave({
        application_id: Number(applicationId),
        round_name: roundName.trim(),
        scheduled_at: isoDate,
        duration_minutes: Number(durationMinutes) || 45,
        mode,
        outcome,
        location_or_link: locationOrLink.trim(),
        interviewer_name: interviewerName.trim(),
        interviewer_role: interviewerRole.trim(),
        feedback: feedback.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save interview.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={initial?.id ? 'Edit Interview Round' : 'Schedule Interview Round'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="modal-body">
          {error && (
            <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '10px 12px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
              {error}
            </div>
          )}
          <div className="form-grid">
            <div className="form-field full">
              <label className="form-label">Application *</label>
              <select
                className="select"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                disabled={Boolean(initial?.id)}
                required
              >
                {applications.length === 0 && <option value="">No applications available</option>}
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.company_name} — {a.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <label className="form-label">Round Name *</label>
              <input
                className="input"
                value={roundName}
                onChange={(e) => setRoundName(e.target.value)}
                placeholder="e.g. Technical Round 1, System Design, HR Round"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Date & Time *</label>
              <input
                type="datetime-local"
                className="input"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Duration (minutes)</label>
              <input
                type="number"
                min={10}
                max={300}
                className="input"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Mode</label>
              <select
                className="select"
                value={mode}
                onChange={(e) => setMode(e.target.value as Interview['mode'])}
              >
                {INTERVIEW_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Outcome</label>
              <select
                className="select"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as Interview['outcome'])}
              >
                {INTERVIEW_OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <label className="form-label">Meeting Link or Venue</label>
              <input
                className="input"
                value={locationOrLink}
                onChange={(e) => setLocationOrLink(e.target.value)}
                placeholder="https://meet.google.com/... or Room 302"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Interviewer Name</label>
              <input
                className="input"
                value={interviewerName}
                onChange={(e) => setInterviewerName(e.target.value)}
                placeholder="e.g. Siddharth Menon"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Interviewer Role</label>
              <input
                className="input"
                value={interviewerRole}
                onChange={(e) => setInterviewerRole(e.target.value)}
                placeholder="e.g. Staff Engineer"
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Preparation / Post-Round Feedback</label>
              <textarea
                className="textarea"
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Questions asked, topics to revise, or feedback..."
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !applicationId}>
            {saving ? 'Saving...' : initial?.id ? 'Save Changes' : 'Schedule Round'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* Prep Note Modal */
interface PrepNoteModalProps {
  initial?: Partial<PrepNote> | null;
  companies: Company[];
  applications: Application[];
  onClose: () => void;
  onSave: (payload: Partial<PrepNote>) => Promise<void>;
}

export function PrepNoteModal({
  initial,
  companies,
  applications,
  onClose,
  onSave,
}: PrepNoteModalProps) {
  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState(initial?.category || 'Company Research');
  const [companyId, setCompanyId] = useState(initial?.company_id ? String(initial.company_id) : '');
  const [applicationId, setApplicationId] = useState(
    initial?.application_id ? String(initial.application_id) : ''
  );
  const [content, setContent] = useState(initial?.content || '');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(initial?.checklist || []);
  const [newItemText, setNewItemText] = useState('');
  const [isPinned, setIsPinned] = useState(Boolean(initial?.is_pinned));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addChecklistItem = () => {
    if (!newItemText.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: String(Date.now() + Math.random()), text: newItemText.trim(), done: false },
    ]);
    setNewItemText('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Note title is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        category,
        company_id: companyId ? Number(companyId) : null,
        application_id: applicationId ? Number(applicationId) : null,
        content: content.trim(),
        checklist,
        is_pinned: isPinned,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save prep note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={initial?.id ? 'Edit Preparation Note' : 'New Preparation Note'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="modal-body">
          {error && (
            <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '10px 12px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="form-field full">
              <label className="form-label">Title *</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Stripe Integration Round Prep"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as PrepNote['category'])}
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ justifyContent: 'flex-end' }}>
              <label className="checklist-item" style={{ marginTop: 18 }}>
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                <span style={{ fontWeight: 600 }}>Pin note to top</span>
              </label>
            </div>

            <div className="form-field">
              <label className="form-label">Link to Company (optional)</label>
              <select
                className="select"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
              >
                <option value="">General / No Company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Link to Application (optional)</label>
              <select
                className="select"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
              >
                <option value="">General / No Application</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.company_name} — {a.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <label className="form-label">Notes & Key Takeaways</label>
              <textarea
                className="textarea"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write key concepts, STAR stories, architecture notes, or questions to ask..."
              />
            </div>

            <div className="form-field full">
              <label className="form-label">Preparation Checklist</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                  placeholder="Add a prep task and press Enter..."
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addChecklistItem}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              {checklist.length > 0 && (
                <div className="sub-card" style={{ marginTop: 8, padding: '8px 12px' }}>
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <label className="checklist-item" style={{ flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            setChecklist((prev) =>
                              prev.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x))
                            )
                          }
                        />
                        <span className={item.done ? 'checklist-done' : ''}>{item.text}</span>
                      </label>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 26, height: 26 }}
                        onClick={() =>
                          setChecklist((prev) => prev.filter((x) => x.id !== item.id))
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : initial?.id ? 'Save Changes' : 'Create Note'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
