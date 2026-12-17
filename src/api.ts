import type {
  Application,
  ApplicationDetail,
  ApplicationStatus,
  Company,
  DashboardData,
  Interview,
  PrepNote,
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: () => request<DashboardData>('/api/dashboard'),

  // Companies
  getCompanies: (q = '') =>
    request<Company[]>(`/api/companies${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  createCompany: (payload: Partial<Company>) =>
    request<Company>('/api/companies', { method: 'POST', body: JSON.stringify(payload) }),
  updateCompany: (id: number, payload: Partial<Company>) =>
    request<Company>(`/api/companies/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCompany: (id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/companies/${id}`, { method: 'DELETE' }),

  // Applications
  getApplications: (params?: { q?: string; status?: string; priority?: string; work_mode?: string }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.status && params.status !== 'All') search.set('status', params.status);
    if (params?.priority && params.priority !== 'All') search.set('priority', params.priority);
    if (params?.work_mode && params.work_mode !== 'All') search.set('work_mode', params.work_mode);
    const qs = search.toString();
    return request<Application[]>(`/api/applications${qs ? `?${qs}` : ''}`);
  },
  getApplicationDetail: (id: number) => request<ApplicationDetail>(`/api/applications/${id}`),
  createApplication: (payload: Partial<Application> & { status_note?: string }) =>
    request<Application>('/api/applications', { method: 'POST', body: JSON.stringify(payload) }),
  updateApplication: (id: number, payload: Partial<Application> & { status_note?: string }) =>
    request<Application>(`/api/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateApplicationStatus: (id: number, status: ApplicationStatus, note?: string) =>
    request<Application>(`/api/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  deleteApplication: (id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/applications/${id}`, { method: 'DELETE' }),

  // Interviews
  getInterviews: (params?: { outcome?: string; application_id?: number }) => {
    const search = new URLSearchParams();
    if (params?.outcome && params.outcome !== 'All') search.set('outcome', params.outcome);
    if (params?.application_id) search.set('application_id', String(params.application_id));
    const qs = search.toString();
    return request<Interview[]>(`/api/interviews${qs ? `?${qs}` : ''}`);
  },
  createInterview: (payload: Partial<Interview>) =>
    request<Interview>('/api/interviews', { method: 'POST', body: JSON.stringify(payload) }),
  updateInterview: (id: number, payload: Partial<Interview>) =>
    request<Interview>(`/api/interviews/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteInterview: (id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/interviews/${id}`, { method: 'DELETE' }),

  // Prep Notes
  getNotes: (params?: { q?: string; category?: string; company_id?: number; application_id?: number }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.category && params.category !== 'All') search.set('category', params.category);
    if (params?.company_id) search.set('company_id', String(params.company_id));
    if (params?.application_id) search.set('application_id', String(params.application_id));
    const qs = search.toString();
    return request<PrepNote[]>(`/api/notes${qs ? `?${qs}` : ''}`);
  },
  createNote: (payload: Partial<PrepNote>) =>
    request<PrepNote>('/api/notes', { method: 'POST', body: JSON.stringify(payload) }),
  updateNote: (id: number, payload: Partial<PrepNote>) =>
    request<PrepNote>(`/api/notes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteNote: (id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/notes/${id}`, { method: 'DELETE' }),
};
