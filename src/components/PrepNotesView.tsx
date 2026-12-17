import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { NOTE_CATEGORIES, type PrepNote } from '../types';
import { formatDate } from '../utils';

interface PrepNotesViewProps {
  notes: PrepNote[];
  onCreateNote: () => void;
  onEditNote: (note: PrepNote) => void;
  onDeleteNote: (note: PrepNote) => void;
  onTogglePin: (note: PrepNote) => void;
  onToggleChecklist: (note: PrepNote, itemId: string) => void;
}

export function PrepNotesView({
  notes,
  onCreateNote,
  onEditNote,
  onDeleteNote,
  onTogglePin,
  onToggleChecklist,
}: PrepNotesViewProps) {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = notes.filter((n) => {
    if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${n.title} ${n.content} ${n.category} ${n.company_name || ''} ${n.application_role || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search prep notes, topics, companies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select select-inline"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {NOTE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={onCreateNote}>
          <Plus size={16} /> New Prep Note
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BookOpen size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
            <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
              No preparation notes found
            </div>
            <div style={{ fontSize: 13 }}>
              Create notes for DSA patterns, System Design, STAR stories, or company research.
            </div>
          </div>
        </div>
      ) : (
        <div className="cards-grid">
          {filtered.map((note) => {
            const doneCount = note.checklist.filter((c) => c.done).length;
            return (
              <div
                key={note.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: note.is_pinned ? '#93c5fd' : undefined,
                }}
              >
                <div className="card-header">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {note.is_pinned && <Pin size={14} color="#2563eb" />}
                      <span>{note.title}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      <span className="chip" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                        {note.category}
                      </span>
                      {note.company_name && (
                        <span
                          className="chip"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Building2 size={11} />
                          {note.company_name}
                          {note.application_role ? ` · ${note.application_role}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="icon-btn"
                      title={note.is_pinned ? 'Unpin note' : 'Pin note'}
                      onClick={() => onTogglePin(note)}
                    >
                      <Pin size={14} color={note.is_pinned ? '#2563eb' : undefined} />
                    </button>
                    <button className="icon-btn" title="Edit note" onClick={() => onEditNote(note)}>
                      <Pencil size={14} />
                    </button>
                    <button
                      className="icon-btn"
                      title="Delete note"
                      onClick={() => onDeleteNote(note)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {note.content && (
                    <div
                      style={{
                        fontSize: 13,
                        color: '#334155',
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.55,
                      }}
                    >
                      {note.content}
                    </div>
                  )}

                  {note.checklist.length > 0 && (
                    <div className="sub-card" style={{ padding: '10px 12px' }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: '#64748b',
                          textTransform: 'uppercase',
                          marginBottom: 6,
                        }}
                      >
                        Checklist ({doneCount}/{note.checklist.length})
                      </div>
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

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 8,
                      fontSize: 11,
                      color: '#94a3b8',
                    }}
                  >
                    Updated {formatDate(note.updated_at)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
