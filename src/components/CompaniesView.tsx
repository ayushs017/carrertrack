import { useState } from 'react';
import {
  Building2,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import type { Company } from '../types';
import { isHttpUrl } from '../utils';

interface CompaniesViewProps {
  companies: Company[];
  onCreateCompany: () => void;
  onEditCompany: (company: Company) => void;
  onDeleteCompany: (company: Company) => void;
  onAddApplicationForCompany: (company: Company) => void;
}

export function CompaniesView({
  companies,
  onCreateCompany,
  onEditCompany,
  onDeleteCompany,
  onAddApplicationForCompany,
}: CompaniesViewProps) {
  const [search, setSearch] = useState('');

  const filtered = companies.filter((c) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      c.tech_stack.toLowerCase().includes(q) ||
      c.recruiter_name.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search companies, tech stack, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <button className="btn btn-primary" onClick={onCreateCompany}>
          <Plus size={16} /> Add Company
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Building2 size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
            <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
              No companies match your search
            </div>
            <div style={{ fontSize: 13 }}>Add a target company to store HR contacts and research notes.</div>
          </div>
        </div>
      ) : (
        <div className="cards-grid">
          {filtered.map((company) => (
            <div key={company.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="card-header">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="card-title">{company.name}</div>
                    {isHttpUrl(company.website) && (
                      <a href={company.website} target="_blank" rel="noreferrer" title="Company website">
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <div className="card-subtitle">
                    {company.industry || 'General Tech'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="icon-btn"
                    title="Edit company"
                    onClick={() => onEditCompany(company)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="icon-btn"
                    title="Delete company"
                    onClick={() => onDeleteCompany(company)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {company.location && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#475569' }}>
                    <MapPin size={14} color="#64748b" /> {company.location}
                  </div>
                )}

                {(company.recruiter_name || company.recruiter_email) && (
                  <div className="sub-card" style={{ padding: '10px 12px', fontSize: 12 }}>
                    {company.recruiter_name && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                        <User size={13} color="#64748b" /> {company.recruiter_name}
                      </div>
                    )}
                    {company.recruiter_email && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#2563eb', marginTop: 3 }}>
                        <Mail size={13} /> {company.recruiter_email}
                      </div>
                    )}
                  </div>
                )}

                {company.tech_stack && (
                  <div className="chip-list">
                    {company.tech_stack
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((tech) => (
                        <span key={tech} className="chip">
                          {tech}
                        </span>
                      ))}
                  </div>
                )}

                {company.notes && (
                  <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                    {company.notes}
                  </p>
                )}

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    color: '#64748b',
                  }}
                >
                  <span>
                    <strong>{company.application_count}</strong> application(s) ·{' '}
                    <strong>{company.note_count}</strong> note(s)
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onAddApplicationForCompany(company)}
                  >
                    <Plus size={13} /> Apply
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
