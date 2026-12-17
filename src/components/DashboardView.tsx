import {
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { APPLICATION_STATUSES, type ApplicationStatus, type DashboardData } from '../types';
import { formatDate, formatDateTime, getCountdownLabel, isHttpUrl } from '../utils';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigateApplications: (statusFilter?: ApplicationStatus) => void;
  onNavigateInterviews: () => void;
  onNavigateNotes: () => void;
  onSelectApplication: (id: number) => void;
}

const STAGE_COLORS: Record<string, string> = {
  Wishlist: '#94a3b8',
  Applied: '#3b82f6',
  Assessment: '#8b5cf6',
  Interviewing: '#f59e0b',
  Offer: '#10b981',
  Accepted: '#059669',
  Rejected: '#ef4444',
  Withdrawn: '#64748b',
};

export function DashboardView({
  data,
  loading,
  onNavigateApplications,
  onNavigateInterviews,
  onNavigateNotes,
  onSelectApplication,
}: DashboardViewProps) {
  if (loading && !data) {
    return (
      <div className="card">
        <div className="card-body empty-state">Loading placement dashboard...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <div className="card-body empty-state">Unable to load dashboard analytics.</div>
      </div>
    );
  }

  const { kpis, statusCounts, weeklyActivity, upcomingInterviews, upcomingDeadlines, recentHistory } =
    data;

  const maxStageCount = Math.max(1, ...APPLICATION_STATUSES.map((s) => statusCounts[s] || 0));
  const maxWeeklyVal = Math.max(
    2,
    ...weeklyActivity.map((w) => Math.max(w.applications, w.interviews))
  );

  return (
    <div>
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Applications</span>
            <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Briefcase size={18} />
            </div>
          </div>
          <div className="kpi-value">{kpis.totalApplications}</div>
          <div className="kpi-meta">
            {kpis.submittedCount} submitted across {kpis.companyCount} companies
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Pipeline</span>
            <div className="kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="kpi-value">{kpis.activeCount}</div>
          <div className="kpi-meta">
            {kpis.responseRate}% response rate · {kpis.interviewRate}% interview rate
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Upcoming Interviews</span>
            <div className="kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
              <CalendarClock size={18} />
            </div>
          </div>
          <div className="kpi-value">{kpis.upcomingInterviewsCount}</div>
          <div className="kpi-meta">
            {upcomingInterviews[0]
              ? `Next: ${upcomingInterviews[0].company_name}`
              : 'No rounds scheduled yet'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Offers Received</span>
            <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <Award size={18} />
            </div>
          </div>
          <div className="kpi-value">{kpis.offersCount}</div>
          <div className="kpi-meta">
            {(statusCounts['Accepted'] || 0) > 0
              ? `${statusCounts['Accepted']} offer accepted`
              : 'Includes Offer & Accepted stages'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Prep Readiness</span>
            <div className="kpi-icon" style={{ background: '#ecfeff', color: '#0891b2' }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-value">{kpis.prepCompletionRate}%</div>
          <div className="kpi-meta">
            {kpis.completedPrepTasks}/{kpis.totalPrepTasks} checklist tasks across {kpis.prepNotesCount} notes
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="dashboard-grid-2">
        {/* Placement Funnel */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Placement Pipeline Funnel</div>
              <div className="card-subtitle">Click any stage to filter applications</div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateApplications()}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              {APPLICATION_STATUSES.map((stage) => {
                const count = statusCounts[stage] || 0;
                const pct = Math.round((count / maxStageCount) * 100);
                return (
                  <button
                    key={stage}
                    onClick={() => onNavigateApplications(stage)}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '110px 1fr 36px',
                      alignItems: 'center',
                      gap: '12px',
                      border: 'none',
                      background: 'transparent',
                      padding: '4px 0',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      {stage}
                    </span>
                    <div
                      style={{
                        height: '12px',
                        borderRadius: '999px',
                        background: '#f1f5f9',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${count > 0 ? Math.max(8, pct) : 0}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: STAGE_COLORS[stage] || '#3b82f6',
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        textAlign: 'right',
                        color: '#0f172a',
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Weekly Activity SVG Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Weekly Activity Trend</div>
              <div className="card-subtitle">Applications submitted vs. interviews scheduled (last 6 weeks)</div>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12px', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#2563eb' }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: '#2563eb' }} />
                Applied
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#f59e0b' }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: '#f59e0b' }} />
                Interviews
              </span>
            </div>
          </div>
          <div className="card-body">
            <svg viewBox="0 0 480 210" style={{ width: '100%', height: '210px', display: 'block' }}>
              {[0, 0.5, 1].map((ratio, idx) => {
                const y = 165 - ratio * 130;
                const val = Math.round(maxWeeklyVal * ratio);
                return (
                  <g key={idx}>
                    <line x1="32" y1={y} x2="466" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="6" y={y + 4} fontSize="10" fill="#64748b">
                      {val}
                    </text>
                  </g>
                );
              })}

              {weeklyActivity.map((week, idx) => {
                const groupX = 48 + idx * 70;
                const appH = (week.applications / maxWeeklyVal) * 130;
                const intH = (week.interviews / maxWeeklyVal) * 130;
                return (
                  <g key={week.label}>
                    <rect
                      x={groupX}
                      y={165 - appH}
                      width="18"
                      height={Math.max(appH, week.applications > 0 ? 4 : 0)}
                      rx="4"
                      fill="#2563eb"
                    />
                    <rect
                      x={groupX + 22}
                      y={165 - intH}
                      width="18"
                      height={Math.max(intH, week.interviews > 0 ? 4 : 0)}
                      rx="4"
                      fill="#f59e0b"
                    />
                    {week.applications > 0 && (
                      <text
                        x={groupX + 9}
                        y={160 - appH}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#1e40af"
                      >
                        {week.applications}
                      </text>
                    )}
                    {week.interviews > 0 && (
                      <text
                        x={groupX + 31}
                        y={160 - intH}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#b45309"
                      >
                        {week.interviews}
                      </text>
                    )}
                    <text
                      x={groupX + 20}
                      y="186"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#64748b"
                    >
                      {week.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Upcoming Interviews, Deadlines, Recent Stage Transitions */}
      <div className="dashboard-grid-3">
        {/* Upcoming Interviews */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Upcoming Interviews</div>
              <div className="card-subtitle">Next scheduled rounds</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onNavigateInterviews}>
              Manage <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body">
            {upcomingInterviews.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 8px' }}>
                No upcoming interviews scheduled.
              </div>
            ) : (
              <div className="list-stack">
                {upcomingInterviews.map((iv) => {
                  const countdown = getCountdownLabel(iv.scheduled_at);
                  return (
                    <div
                      key={iv.id}
                      className="sub-card"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelectApplication(iv.application_id)}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>{iv.company_name}</strong>
                        {countdown.text && (
                          <span
                            className={`badge ${countdown.urgent ? 'badge-interviewing' : 'badge-applied'}`}
                          >
                            {countdown.text}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                        {iv.round_name}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 8,
                          fontSize: 12,
                          color: '#64748b',
                        }}
                      >
                        <span>
                          {formatDateTime(iv.scheduled_at)} · {iv.mode}
                        </span>
                        {isHttpUrl(iv.location_or_link) && (
                          <a
                            href={iv.location_or_link}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          >
                            Join <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Action Deadlines</div>
              <div className="card-subtitle">Applications & assignments due soon</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onNavigateNotes}>
              Prep Hub <ArrowRight size={14} />
            </button>
          </div>
          <div className="card-body">
            {upcomingDeadlines.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 8px' }}>
                No active deadlines set.
              </div>
            ) : (
              <div className="list-stack">
                {upcomingDeadlines.map((app) => (
                  <div
                    key={app.id}
                    className="sub-card"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onSelectApplication(app.id)}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{app.company_name}</strong>
                      <StatusBadge status={app.status} />
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>{app.role}</div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        marginTop: 7,
                        fontSize: 12,
                        color: '#64748b',
                      }}
                    >
                      <Clock size={12} /> Due {formatDate(app.deadline)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Status Timeline */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Progress</div>
              <div className="card-subtitle">Latest application stage transitions</div>
            </div>
          </div>
          <div className="card-body">
            {recentHistory.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 8px' }}>
                No status updates yet.
              </div>
            ) : (
              <div className="timeline">
                {recentHistory.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="timeline-item"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onSelectApplication(item.application_id)}
                  >
                    <div className="timeline-dot" />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                        {item.company_name}{' '}
                        <span style={{ fontWeight: 400, color: '#64748b' }}>
                          → {item.to_status}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                        {item.note || item.role}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                        {formatDate(item.changed_at)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
