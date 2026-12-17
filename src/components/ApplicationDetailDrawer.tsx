import { useState } from 'react';
import {
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Plus,
  StickyNote,
  X,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationDetail,
  type ApplicationStatus,
  type Interview,
  type PrepNote,
} from '../types';
import { formatDate, formatDateTime, isHttpUrl } from '../utils';
import { OutcomeBadge, PriorityBadge, StatusBadge } from './StatusBadge';

interface ApplicationDetailDrawerProps {
  detail: ApplicationDetail | null;
  loading: boolean;
  onClose: () => void;
  onEditApplication: (app: Application) => void;
  onStatusChange: (id: number, status: ApplicationStatus) => void;
  onAddInterview: (applicationId: number) => void;
  onEditInterview: (interview: Interview) => void;
  onAddPrepNote: (applicationId: number, companyId: number | null) => void;
  onEditPrepNote: (note: PrepNote) => void;
  onToggleChecklist: (note: PrepNote, itemId: string) => void;
}

export function ApplicationDetailDrawer({
  detail,
  loading,
  onClose,
  onEditApplication,
  onStatusChange,
  onAddInterview,
  onEditInterview,
  onAddPrepNote,
  onEditPrepNote,
  onToggleChecklist,
}: ApplicationDetailDrawerProps) {
  const [tab, setTab] = useState<'overview' | 'interviews' | 'notes'>('overview');

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            {detail ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: 19, fontWeight: 800 }}>{detail.company_name}</h2>
                  <StatusBadge status={detail.status} />
                  <PriorityBadge priority={detail.priority} />
                </div>
                <div style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>{detail.role}</div>
              </>
            ) : (
              <h2 style={{ fontSize: 18 }}>Application Details</h2>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {detail && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onEditApplication(detail)}
              >
                <Pencil size={13} /> Edit
              </button>
            )}
            <button className="icon-btn" onClick={onClose} aria-label="Close drawer">
              <X size={16} />
            </button>
          </div>
        </div>

        {loading || !detail ? (
          <div className="drawer-body">
            <div className="empty-state">Loading application details...</div>
          </div>
        ) : (
          <div className="drawer-body">
            {/* Quick Status Bar */}
            <div
              className="sub-card"
              style={{
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  Application Stage
                </div>
                <div style={{ fontSize: 13, color: '#334155', marginTop: 2 }}>
                  Applied {formatDate(detail.applied_date)} · Source: {detail.source || '—'}
                </div>
              </div>
              <select
                className="select"
                value={detail.status}
                onChange={(e) => onStatusChange(detail.id, e.target.value as ApplicationStatus)}
                style={{ width: 'auto', minWidth: 150, fontWeight: 600 }}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Sub-navigation tabs */}
            <div className="segmented" style={{ marginBottom: 18, width: '100%' }}>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={tab === 'overview' ? 'active' : ''}
                onClick={() => setTab('overview')}
              >
                Overview & History
              </button>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={tab === 'interviews' ? 'active' : ''}
                onClick={() => setTab('interviews')}
              >
                Interviews ({detail.interviews.length})
              </button>
              <button
                style={{ flex: 1, justifyContent: 'center' }}
                className={tab === 'notes' ? 'active' : ''}
                onClick={() => setTab('notes')}
              >
                Prep Notes ({detail.prepNotes.length})
              </button>
            </div>

            {tab === 'overview' && (
              <div className="list-stack" style={{ gap: 16 }}>
                <div className="sub-card">
                  <div className="form-grid" style={{ gap: 12 }}>
                    <div>
                      <div className="form-label">Work Mode & Location</div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>
                        {detail.work_mode} {detail.location ? `· ${detail.location}` : ''}
                      </div>
                    </div>
                    <div>
                      <div className="form-label">Compensation</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>
                        {detail.compensation || 'Not specified'}
                      </div>
                    </div>
                    <div>
                      <div className="form-label">Deadline</div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>{formatDate(detail.deadline)}</div>
                    </div>
                    <div>
                      <div className="form-label">Job Posting</div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>
                        {isHttpUrl(detail.job_url) ? (
                          <a
                            href={detail.job_url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            View Listing <ExternalLink size={12} />
                          </a>
                        ) : (
                          '—'
                        )}
                      </div>
                    </div>
                  </div>
                  {detail.notes && (
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                      <div className="form-label">Application Notes</div>
                      <div
                        style={{
                          fontSize: 13,
                          color: '#334155',
                          whiteSpace: 'pre-wrap',
                          marginTop: 4,
                          lineHeight: 1.5,
                        }}
                      >
                        {detail.notes}
                      </div>
                    </div>
                  )}
                </div>

                {detail.company && (
                  <div className="sub-card">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontWeight: 700,
                        fontSize: 13,
                        marginBottom: 8,
                      }}
                    >
                      <Building2 size={15} /> Company & Recruiter Details
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13 }}>
                      {detail.company.industry && (
                        <div>
                          <strong>Industry:</strong> {detail.company.industry}
                        </div>
                      )}
                      {detail.company.location && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <MapPin size={13} color="#64748b" /> {detail.company.location}
                        </div>
                      )}
                      {(detail.company.recruiter_name || detail.company.recruiter_email) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Mail size={13} color="#64748b" />
                          <span>{detail.company.recruiter_name}</span>
                          {detail.company.recruiter_email && (
                            <span style={{ color: '#2563eb' }}>({detail.company.recruiter_email})</span>
                          )}
                        </div>
                      )}
                      {detail.company.tech_stack && (
                        <div className="chip-list" style={{ marginTop: 4 }}>
                          {detail.company.tech_stack.split(',').map((t) => (
                            <span key={t.trim()} className="chip">
                              {t.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="sub-card">
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>
                    Status Timeline
                  </div>
                  <div className="timeline">
                    {detail.history.map((h) => (
                      <div key={h.id} className="timeline-item">
                        <div className="timeline-dot" />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>
                            {h.from_status ? `${h.from_status} → ${h.to_status}` : h.to_status}
                          </div>
                          {h.note && (
                            <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                              {h.note}
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                            {formatDateTime(h.changed_at)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'interviews' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontSize: 13, color: '#475569' }}>
                    Track each assessment & interview round for this role
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onAddInterview(detail.id)}
                  >
                    <Plus size={14} /> Add Round
                  </button>
                </div>

                {detail.interviews.length === 0 ? (
                  <div className="empty-state">
                    <Calendar size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                    <div>No interview rounds logged yet.</div>
                  </div>
                ) : (
                  <div className="list-stack">
                    {detail.interviews.map((iv) => (
                      <div key={iv.id} className="sub-card">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{iv.round_name}</div>
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                              {formatDateTime(iv.scheduled_at)} · {iv.duration_minutes} mins · {iv.mode}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <OutcomeBadge outcome={iv.outcome} />
                            <button
                              className="icon-btn"
                              onClick={() => onEditInterview(iv)}
                              title="Edit round"
                            >
                              <Pencil size={13} />
                            </button>
                          </div>
                        </div>

                        {(iv.interviewer_name || iv.location_or_link) && (
                          <div style={{ fontSize: 12, color: '#334155', marginTop: 8 }}>
                            {iv.interviewer_name && (
                              <div>
                                <strong>Interviewer:</strong> {iv.interviewer_name}
                                {iv.interviewer_role ? ` (${iv.interviewer_role})` : ''}
                              </div>
                            )}
                            {iv.location_or_link && (
                              <div style={{ marginTop: 3 }}>
                                <strong>Link / Venue:</strong>{' '}
                                {isHttpUrl(iv.location_or_link) ? (
                                  <a href={iv.location_or_link} target="_blank" rel="noreferrer">
                                    {iv.location_or_link}
                                  </a>
                                ) : (
                                  iv.location_or_link
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {iv.feedback && (
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 8,
                              borderTop: '1px solid #e2e8f0',
                              fontSize: 12,
                              color: '#475569',
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            {iv.feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'notes' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontSize: 13, color: '#475569' }}>
                    Role & company-specific preparation notes
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onAddPrepNote(detail.id, detail.company_id)}
                  >
                    <Plus size={14} /> Add Prep Note
                  </button>
                </div>

                {detail.prepNotes.length === 0 ? (
                  <div className="empty-state">
                    <StickyNote size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                    <div>No preparation notes linked to this role yet.</div>
                  </div>
                ) : (
                  <div className="list-stack">
                    {detail.prepNotes.map((note) => (
                      <div key={note.id} className="sub-card">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{note.title}</div>
                            <span className="chip" style={{ marginTop: 4, display: 'inline-block' }}>
                              {note.category}
                            </span>
                          </div>
                          <button
                            className="icon-btn"
                            onClick={() => onEditPrepNote(note)}
                            title="Edit prep note"
                          >
                            <Pencil size={13} />
                          </button>
                        </div>

                        {note.content && (
                          <div
                            style={{
                              fontSize: 13,
                              color: '#334155',
                              whiteSpace: 'pre-wrap',
                              marginTop: 8,
                              lineHeight: 1.5,
                            }}
                          >
                            {note.content}
                          </div>
                        )}

                        {note.checklist.length > 0 && (
                          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #e2e8f0' }}>
                            {note.checklist.map((item) => (
                              <label key={item.id} className="checklist-item">
                                <input
                                  type="checkbox"
                                  checked={item.done}
                                  onChange={() => onToggleChecklist(note, item.id)}
                                />
                                <span className={item.done ? 'checklist-done' : ''}>{item.text}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
