import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  GraduationCap,
  LayoutDashboard,
  Plus,
} from 'lucide-react';
import { api } from './api';
import { ApplicationDetailDrawer } from './components/ApplicationDetailDrawer';
import { ApplicationsView } from './components/ApplicationsView';
import { CompaniesView } from './components/CompaniesView';
import { DashboardView } from './components/DashboardView';
import { InterviewsView } from './components/InterviewsView';
import {
  ApplicationModal,
  CompanyModal,
  InterviewModal,
  PrepNoteModal,
} from './components/Modals';
import { PrepNotesView } from './components/PrepNotesView';
import type {
  Application,
  ApplicationDetail,
  ApplicationStatus,
  Company,
  DashboardData,
  Interview,
  InterviewOutcome,
  PrepNote,
} from './types';

type NavTab = 'dashboard' | 'applications' | 'interviews' | 'companies' | 'notes';

const TAB_META: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Placement Progress Dashboard',
    subtitle: 'Track pipeline conversion, upcoming interviews, and preparation readiness',
  },
  applications: {
    title: 'Job Applications',
    subtitle: 'Manage job postings, stage transitions, deadlines, and compensation details',
  },
  interviews: {
    title: 'Interview Schedule & Rounds',
    subtitle: 'Coordinate upcoming rounds, meeting links, interviewers, and post-round feedback',
  },
  companies: {
    title: 'Companies & Contacts',
    subtitle: 'Store company profiles, HR/recruiter details, tech stacks, and research notes',
  },
  notes: {
    title: 'Interview Preparation Hub',
    subtitle: 'Organize DSA, System Design, Behavioral STAR stories, and checklists',
  },
};

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [notes, setNotes] = useState<PrepNote[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);
  const [selectedAppDetail, setSelectedAppDetail] = useState<ApplicationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Modals
  const [appModalState, setAppModalState] = useState<{
    open: boolean;
    initial?: Partial<Application> | null;
  }>({ open: false });
  const [companyModalState, setCompanyModalState] = useState<{
    open: boolean;
    initial?: Partial<Company> | null;
  }>({ open: false });
  const [interviewModalState, setInterviewModalState] = useState<{
    open: boolean;
    initial?: Partial<Interview> | null;
  }>({ open: false });
  const [noteModalState, setNoteModalState] = useState<{
    open: boolean;
    initial?: Partial<PrepNote> | null;
  }>({ open: false });

  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  const showToast = useCallback((text: string, error = false) => {
    setToast({ text, error });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [dashData, appsData, compData, ivData, notesData] = await Promise.all([
        api.getDashboard(),
        api.getApplications(),
        api.getCompanies(),
        api.getInterviews(),
        api.getNotes(),
      ]);
      setDashboard(dashData);
      setApplications(appsData);
      setCompanies(compData);
      setInterviews(ivData);
      setNotes(notesData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load CareerTrack data.', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const loadAppDetail = useCallback(
    async (id: number) => {
      setSelectedAppId(id);
      setDetailLoading(true);
      try {
        const detail = await api.getApplicationDetail(id);
        setSelectedAppDetail(detail);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to load application details.', true);
        setSelectedAppId(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [showToast]
  );

  const refreshDetailIfOpen = useCallback(
    async (appId?: number | null) => {
      if (selectedAppId && (!appId || selectedAppId === appId)) {
        const detail = await api.getApplicationDetail(selectedAppId);
        setSelectedAppDetail(detail);
      }
    },
    [selectedAppId]
  );

  // Handlers
  const handleSaveApplication = async (payload: Partial<Application>) => {
    const editingId = appModalState.initial?.id;
    if (editingId) {
      await api.updateApplication(editingId, payload);
      showToast('Application updated');
    } else {
      await api.createApplication(payload);
      showToast('Application added to tracker');
    }
    await refreshAll();
    await refreshDetailIfOpen(editingId);
  };

  const handleStatusChange = async (id: number, status: ApplicationStatus) => {
    try {
      await api.updateApplicationStatus(id, status);
      showToast(`Moved to ${status}`);
      await refreshAll();
      await refreshDetailIfOpen(id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', true);
    }
  };

  const handleDeleteApplication = async (app: Application) => {
    if (!window.confirm(`Delete application for ${app.company_name} — ${app.role}?`)) return;
    try {
      await api.deleteApplication(app.id);
      if (selectedAppId === app.id) {
        setSelectedAppId(null);
        setSelectedAppDetail(null);
      }
      showToast('Application deleted');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete application', true);
    }
  };

  const handleSaveCompany = async (payload: Partial<Company>) => {
    const editingId = companyModalState.initial?.id;
    if (editingId) {
      await api.updateCompany(editingId, payload);
      showToast('Company updated');
    } else {
      await api.createCompany(payload);
      showToast('Company added');
    }
    await refreshAll();
    await refreshDetailIfOpen();
  };

  const handleDeleteCompany = async (company: Company) => {
    if (!window.confirm(`Delete ${company.name}? Linked applications will remain intact.`)) return;
    try {
      await api.deleteCompany(company.id);
      showToast('Company removed');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete company', true);
    }
  };

  const handleSaveInterview = async (payload: Partial<Interview>) => {
    const editingId = interviewModalState.initial?.id;
    if (editingId) {
      await api.updateInterview(editingId, payload);
      showToast('Interview round updated');
    } else {
      await api.createInterview(payload);
      showToast('Interview round scheduled');
    }
    await refreshAll();
    await refreshDetailIfOpen(payload.application_id);
  };

  const handleUpdateInterviewOutcome = async (
    interview: Interview,
    outcome: InterviewOutcome
  ) => {
    try {
      await api.updateInterview(interview.id, { outcome });
      showToast(`Round marked as ${outcome}`);
      await refreshAll();
      await refreshDetailIfOpen(interview.application_id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update outcome', true);
    }
  };

  const handleDeleteInterview = async (interview: Interview) => {
    if (!window.confirm(`Delete interview round "${interview.round_name}"?`)) return;
    try {
      await api.deleteInterview(interview.id);
      showToast('Interview round deleted');
      await refreshAll();
      await refreshDetailIfOpen(interview.application_id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete interview', true);
    }
  };

  const handleSaveNote = async (payload: Partial<PrepNote>) => {
    const editingId = noteModalState.initial?.id;
    if (editingId) {
      await api.updateNote(editingId, payload);
      showToast('Prep note updated');
    } else {
      await api.createNote(payload);
      showToast('Prep note created');
    }
    await refreshAll();
    await refreshDetailIfOpen(payload.application_id);
  };

  const handleToggleNotePin = async (note: PrepNote) => {
    try {
      await api.updateNote(note.id, { is_pinned: !note.is_pinned });
      await refreshAll();
      await refreshDetailIfOpen(note.application_id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update pin', true);
    }
  };

  const handleToggleChecklist = async (note: PrepNote, itemId: string) => {
    const nextChecklist = note.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    try {
      await api.updateNote(note.id, { checklist: nextChecklist });
      await refreshAll();
      await refreshDetailIfOpen(note.application_id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update checklist', true);
    }
  };

  const handleDeleteNote = async (note: PrepNote) => {
    if (!window.confirm(`Delete prep note "${note.title}"?`)) return;
    try {
      await api.deleteNote(note.id);
      showToast('Prep note deleted');
      await refreshAll();
      await refreshDetailIfOpen(note.application_id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete prep note', true);
    }
  };

  const upcomingCount = interviews.filter(
    (i) => i.outcome === 'Upcoming' || i.outcome === 'Rescheduled'
  ).length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={20} />
          </div>
          <div>
            <div className="brand-title">CareerTrack</div>
            <div className="brand-subtitle">Placement Management</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span className="nav-item-left">
              <LayoutDashboard size={17} /> Dashboard
            </span>
          </button>

          <button
            className={`nav-item ${activeTab === 'applications' ? 'active' : ''}`}
            onClick={() => setActiveTab('applications')}
          >
            <span className="nav-item-left">
              <Briefcase size={17} /> Applications
            </span>
            <span className="nav-badge">{applications.length}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'interviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('interviews')}
          >
            <span className="nav-item-left">
              <CalendarClock size={17} /> Interviews
            </span>
            <span className="nav-badge">{upcomingCount}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'companies' ? 'active' : ''}`}
            onClick={() => setActiveTab('companies')}
          >
            <span className="nav-item-left">
              <Building2 size={17} /> Companies
            </span>
            <span className="nav-badge">{companies.length}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => setActiveTab('notes')}
          >
            <span className="nav-item-left">
              <BookOpen size={17} /> Prep Notes
            </span>
            <span className="nav-badge">{notes.length}</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-tip">
            <strong>Placement Tip</strong>
            Log round feedback within 30 minutes of each interview while questions and edge cases are fresh.
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 className="topbar-title">{TAB_META[activeTab].title}</h1>
            <div className="topbar-subtitle">{TAB_META[activeTab].subtitle}</div>
          </div>

          <div className="topbar-actions">
            <button
              className="btn btn-primary"
              onClick={() => setAppModalState({ open: true, initial: null })}
            >
              <Plus size={16} /> New Application
            </button>
          </div>
        </header>

        <main className="content">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={dashboard}
              loading={loading}
              onNavigateApplications={(stage) => {
                setStatusFilter(stage || 'All');
                setActiveTab('applications');
              }}
              onNavigateInterviews={() => setActiveTab('interviews')}
              onNavigateNotes={() => setActiveTab('notes')}
              onSelectApplication={loadAppDetail}
            />
          )}

          {activeTab === 'applications' && (
            <ApplicationsView
              applications={applications}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onSelectApplication={loadAppDetail}
              onCreateApplication={() => setAppModalState({ open: true, initial: null })}
              onEditApplication={(app) => setAppModalState({ open: true, initial: app })}
              onDeleteApplication={handleDeleteApplication}
              onStatusChange={handleStatusChange}
            />
          )}

          {activeTab === 'interviews' && (
            <InterviewsView
              interviews={interviews}
              onCreateInterview={() => setInterviewModalState({ open: true, initial: null })}
              onEditInterview={(iv) => setInterviewModalState({ open: true, initial: iv })}
              onDeleteInterview={handleDeleteInterview}
              onUpdateOutcome={handleUpdateInterviewOutcome}
              onSelectApplication={loadAppDetail}
            />
          )}

          {activeTab === 'companies' && (
            <CompaniesView
              companies={companies}
              onCreateCompany={() => setCompanyModalState({ open: true, initial: null })}
              onEditCompany={(c) => setCompanyModalState({ open: true, initial: c })}
              onDeleteCompany={handleDeleteCompany}
              onAddApplicationForCompany={(c) =>
                setAppModalState({
                  open: true,
                  initial: {
                    company_id: c.id,
                    company_name: c.name,
                    location: c.location,
                  },
                })
              }
            />
          )}

          {activeTab === 'notes' && (
            <PrepNotesView
              notes={notes}
              onCreateNote={() => setNoteModalState({ open: true, initial: null })}
              onEditNote={(note) => setNoteModalState({ open: true, initial: note })}
              onDeleteNote={handleDeleteNote}
              onTogglePin={handleToggleNotePin}
              onToggleChecklist={handleToggleChecklist}
            />
          )}
        </main>
      </div>

      {selectedAppId !== null && (
        <ApplicationDetailDrawer
          detail={selectedAppDetail}
          loading={detailLoading}
          onClose={() => {
            setSelectedAppId(null);
            setSelectedAppDetail(null);
          }}
          onEditApplication={(app) => setAppModalState({ open: true, initial: app })}
          onStatusChange={handleStatusChange}
          onAddInterview={(appId) =>
            setInterviewModalState({ open: true, initial: { application_id: appId } })
          }
          onEditInterview={(iv) => setInterviewModalState({ open: true, initial: iv })}
          onAddPrepNote={(appId, compId) =>
            setNoteModalState({
              open: true,
              initial: { application_id: appId, company_id: compId },
            })
          }
          onEditPrepNote={(note) => setNoteModalState({ open: true, initial: note })}
          onToggleChecklist={handleToggleChecklist}
        />
      )}

      {appModalState.open && (
        <ApplicationModal
          initial={appModalState.initial}
          companies={companies}
          onClose={() => setAppModalState({ open: false })}
          onSave={handleSaveApplication}
        />
      )}

      {companyModalState.open && (
        <CompanyModal
          initial={companyModalState.initial}
          onClose={() => setCompanyModalState({ open: false })}
          onSave={handleSaveCompany}
        />
      )}

      {interviewModalState.open && (
        <InterviewModal
          initial={interviewModalState.initial}
          applications={applications}
          onClose={() => setInterviewModalState({ open: false })}
          onSave={handleSaveInterview}
        />
      )}

      {noteModalState.open && (
        <PrepNoteModal
          initial={noteModalState.initial}
          companies={companies}
          applications={applications}
          onClose={() => setNoteModalState({ open: false })}
          onSave={handleSaveNote}
        />
      )}

      {toast && (
        <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.text}</div>
      )}
    </div>
  );
}

export default App;
