import { useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  Video,
  XCircle,
} from 'lucide-react';
import { INTERVIEW_OUTCOMES, type Interview, type InterviewOutcome } from '../types';
import { formatDateTime, getCountdownLabel, isHttpUrl } from '../utils';
import { OutcomeBadge } from './StatusBadge';

interface InterviewsViewProps {
  interviews: Interview[];
  onCreateInterview: () => void;
  onEditInterview: (interview: Interview) => void;
  onDeleteInterview: (interview: Interview) => void;
  onUpdateOutcome: (interview: Interview, outcome: InterviewOutcome) => void;
  onSelectApplication: (applicationId: number) => void;
}

export function InterviewsView({
  interviews,
  onCreateInterview,
  onEditInterview,
  onDeleteInterview,
  onUpdateOutcome,
  onSelectApplication,
}: InterviewsViewProps) {
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = interviews.filter((iv) => {
    if (outcomeFilter !== 'All' && iv.outcome !== outcomeFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${iv.company_name || ''} ${iv.role || ''} ${iv.round_name} ${iv.interviewer_name} ${iv.feedback}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const upcoming = filtered.filter((i) => i.outcome === 'Upcoming' || i.outcome === 'Rescheduled');
  const completedOrOther = filtered.filter(
    (i) => i.outcome !== 'Upcoming' && i.outcome !== 'Rescheduled'
  );

  const renderInterviewCard = (iv: Interview) => {
    const countdown =
      iv.outcome === 'Upcoming' || iv.outcome === 'Rescheduled'
        ? getCountdownLabel(iv.scheduled_at)
        : null;

    return (
      <div key={iv.id} className="card">
        <div className="card-body">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  onClick={() => onSelectApplication(iv.application_id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    fontSize: 16,
                    fontWeight: 800,
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                >
                  {iv.company_name}
                </button>
                <OutcomeBadge outcome={iv.outcome} />
                {countdown?.text && (
                  <span className={`badge ${countdown.urgent ? 'badge-interviewing' : 'badge-applied'}`}>
                    {countdown.text}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>
                <strong>{iv.round_name}</strong> · {iv.role}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {iv.outcome === 'Upcoming' && (
                <>
                  <button
                    className="btn btn-secondary btn-sm"
                    title="Mark Passed"
                    onClick={() => onUpdateOutcome(iv, 'Passed')}
                  >
                    <Check size={13} color="#059669" /> Passed
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    title="Mark Failed"
                    onClick={() => onUpdateOutcome(iv, 'Failed')}
                  >
                    <XCircle size={13} color="#dc2626" /> Failed
                  </button>
                </>
              )}
              <button className="icon-btn" title="Edit interview" onClick={() => onEditInterview(iv)}>
                <Pencil size={14} />
              </button>
              <button className="icon-btn" title="Delete interview" onClick={() => onDeleteInterview(iv)}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '14px 22px',
              marginTop: 12,
              fontSize: 13,
              color: '#334155',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} color="#64748b" />
              {formatDateTime(iv.scheduled_at)} ({iv.duration_minutes} min)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Video size={14} color="#64748b" />
              {iv.mode}
            </span>
            {iv.interviewer_name && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <User size={14} color="#64748b" />
                {iv.interviewer_name}
                {iv.interviewer_role ? ` (${iv.interviewer_role})` : ''}
              </span>
            )}
            {iv.location_or_link && (
              <span>
                {isHttpUrl(iv.location_or_link) ? (
                  <a
                    href={iv.location_or_link}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                  >
                    Meeting / Test Link <ExternalLink size={12} />
                  </a>
                ) : (
                  <span>Venue: {iv.location_or_link}</span>
                )}
              </span>
            )}
          </div>

          {iv.feedback && (
            <div
              className="sub-card"
              style={{
                marginTop: 12,
                fontSize: 13,
                color: '#334155',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.5,
              }}
            >
              {iv.feedback}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search round, company, interviewer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select select-inline"
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
          >
            <option value="All">All Outcomes</option>
            {INTERVIEW_OUTCOMES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={onCreateInterview}>
          <Plus size={16} /> Schedule Interview
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <CalendarClock size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
            <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
              No interviews found
            </div>
            <div style={{ fontSize: 13 }}>
              Schedule an upcoming assessment or interview round to stay ahead.
            </div>
          </div>
        </div>
      ) : (
        <div className="list-stack" style={{ gap: 20 }}>
          {upcoming.length > 0 && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#334155', marginBottom: 10 }}>
                Upcoming & Active Rounds ({upcoming.length})
              </h3>
              <div className="list-stack">{upcoming.map(renderInterviewCard)}</div>
            </div>
          )}

          {completedOrOther.length > 0 && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#334155', marginBottom: 10 }}>
                Past & Completed Rounds ({completedOrOther.length})
              </h3>
              <div className="list-stack">{completedOrOther.map(renderInterviewCard)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
