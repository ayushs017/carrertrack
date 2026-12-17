import { useState } from 'react';
import {
  Briefcase,
  Calendar,
  ExternalLink,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  PRIORITIES,
  WORK_MODES,
  type Application,
  type ApplicationStatus,
} from '../types';
import { formatDate, formatDateTime, isHttpUrl } from '../utils';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface ApplicationsViewProps {
  applications: Application[];
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onSelectApplication: (id: number) => void;
  onCreateApplication: () => void;
  onEditApplication: (app: Application) => void;
  onDeleteApplication: (app: Application) => void;
  onStatusChange: (id: number, status: ApplicationStatus) => void;
}

export function ApplicationsView({
  applications,
  statusFilter,
  onStatusFilterChange,
  onSelectApplication,
  onCreateApplication,
  onEditApplication,
  onDeleteApplication,
  onStatusChange,
}: ApplicationsViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  const filtered = applications.filter((a) => {
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && a.priority !== priorityFilter) return false;
    if (workModeFilter !== 'All' && a.work_mode !== workModeFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${a.company_name} ${a.role} ${a.location} ${a.source} ${a.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const boardColumns: ApplicationStatus[] = [
    'Wishlist',
    'Applied',
    'Assessment',
    'Interviewing',
    'Offer',
    'Accepted',
    'Rejected',
  ];

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search company, role, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select select-inline"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select select-inline"
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>

          <select
            className="select select-inline"
            aria-label="Filter by work mode"
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value)}
          >
            <option value="All">All Modes</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-group">
          <div className="segmented">
            <button
              className={viewMode === 'table' ? 'active' : ''}
              onClick={() => setViewMode('table')}
            >
              <List size={14} /> Table
            </button>
            <button
              className={viewMode === 'board' ? 'active' : ''}
              onClick={() => setViewMode('board')}
            >
              <Kanban size={14} /> Board
            </button>
          </div>
          <button className="btn btn-primary" onClick={onCreateApplication}>
            <Plus size={16} /> Add Application
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="card">
          <div className="table-wrap">
            {filtered.length === 0 ? (
              <div className="empty-state">
                <Briefcase size={32} style={{ marginBottom: 8, opacity: 0.45 }} />
                <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  No matching applications found
                </div>
                <div style={{ fontSize: 13 }}>
                  Adjust your filters or add a new job application to start tracking.
                </div>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Company & Role</th>
                    <th>Status</th>
                    <th>Mode & Location</th>
                    <th>Compensation</th>
                    <th>Priority</th>
                    <th>Next Interview</th>
                    <th>Applied</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((app) => (
                    <tr
                      key={app.id}
                      className="clickable-row"
                      onClick={() => onSelectApplication(app.id)}
                    >
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{app.company_name}</div>
                        <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                          {app.role}
                        </div>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="select"
                          aria-label={`Status for ${app.company_name} ${app.role}`}
                          value={app.status}
                          onChange={(e) =>
                            onStatusChange(app.id, e.target.value as ApplicationStatus)
                          }
                          style={{
                            width: 'auto',
                            padding: '5px 8px',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {APPLICATION_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{app.work_mode}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {app.location || '—'}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{app.compensation || '—'}</td>
                      <td>
                        <PriorityBadge priority={app.priority} />
                      </td>
                      <td>
                        {app.next_interview_at ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: 12,
                              color: '#1d4ed8',
                              fontWeight: 600,
                            }}
                          >
                            <Calendar size={13} />
                            {formatDateTime(app.next_interview_at)}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>
                            {app.interview_count ? `${app.interview_count} round(s)` : 'None'}
                          </span>
                        )}
                      </td>
                      <td style={{ color: '#64748b', fontSize: 12 }}>
                        {formatDate(app.applied_date)}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          {isHttpUrl(app.job_url) && (
                            <a
                              className="icon-btn"
                              href={app.job_url}
                              target="_blank"
                              rel="noreferrer"
                              title="Open job posting"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                          <button
                            className="icon-btn"
                            title="Edit application"
                            onClick={() => onEditApplication(app)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="icon-btn"
                            title="Delete application"
                            onClick={() => onDeleteApplication(app)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div className="kanban-board">
          {boardColumns.map((colStatus) => {
            const colItems = filtered.filter((a) => a.status === colStatus);
            return (
              <div key={colStatus} className="kanban-col">
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <StatusBadge status={colStatus} />
                  </div>
                  <span className="kanban-count">{colItems.length}</span>
                </div>
                <div className="kanban-cards">
                  {colItems.length === 0 ? (
                    <div
                      style={{
                        fontSize: 12,
                        color: '#94a3b8',
                        textAlign: 'center',
                        padding: '18px 8px',
                      }}
                    >
                      Empty
                    </div>
                  ) : (
                    colItems.map((app) => (
                      <div
                        key={app.id}
                        className="kanban-card"
                        onClick={() => onSelectApplication(app.id)}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: 13 }}>{app.company_name}</strong>
                          <PriorityBadge priority={app.priority} />
                        </div>
                        <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                          {app.role}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: 10,
                            fontSize: 11,
                            color: '#64748b',
                          }}
                        >
                          <span>{app.compensation || app.work_mode}</span>
                          {app.next_interview_at && (
                            <span style={{ color: '#2563eb', fontWeight: 600 }}>
                              Interview: {formatDate(app.next_interview_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
