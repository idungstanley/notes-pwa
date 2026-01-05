'use client';

import { LocalNote, SyncStatus } from '@/app/types';
import { formatDate } from '../utils/formatDate';

interface NoteCardProps {
  note: LocalNote;
  onEdit: (note: LocalNote) => void;
  onDelete: (localId: string) => void;
  onResolveConflict?: (localId: string) => void;
}

const SyncStatusBadge = ({ status }: { status: SyncStatus }) => {
  const configs = {
    synced: {
      bg: 'bg-accent-sage/15',
      text: 'text-accent-sage',
      icon: (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      ),
      label: 'Synced',
    },
    syncing: {
      bg: 'bg-accent-navy/15',
      text: 'text-accent-navy',
      icon: (
        <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ),
      label: 'Syncing',
    },
    pending: {
      bg: 'bg-accent-gold/20',
      text: 'text-amber-700',
      icon: (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      label: 'Pending',
    },
    failed: {
      bg: 'bg-accent-coral/15',
      text: 'text-accent-coral',
      icon: (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      label: 'Failed',
    },
    conflict: {
      bg: 'bg-purple-100',
      text: 'text-purple-700',
      icon: (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      label: 'Conflict',
    },
  };

  const config = configs[status];

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${config.bg} ${config.text}`}>
      {config.icon}
      {config.label}
    </span>
  );
};

export function NoteCard({ note, onEdit, onDelete, onResolveConflict }: NoteCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this note?')) {
      onDelete(note.local_id);
    }
  };

  const handleResolveConflict = (e: React.MouseEvent) => {
    e.stopPropagation();
    onResolveConflict?.(note.local_id);
  };

  const contentPreview = note.content.slice(0, 150) + (note.content.length > 150 ? '...' : '');

  return (
    <article
      onClick={() => onEdit(note)}
      className="group relative p-5 bg-paper-50 border border-paper-300 rounded-lg shadow-paper 
                 hover:shadow-paper-hover hover:border-paper-400 transition-all duration-200 
                 cursor-pointer animate-fade-in"
    >
      {/* Header */}
      <header className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-display text-lg font-semibold text-ink-900 leading-tight line-clamp-2">
          {note.title || 'Untitled'}
        </h3>
        <SyncStatusBadge status={note.sync_status} />
      </header>

      {/* Content preview */}
      <p className="text-ink-600 text-sm leading-relaxed line-clamp-3 mb-4">
        {contentPreview || 'No content'}
      </p>

      {/* Footer */}
      <footer className="flex items-center justify-between">
        <time className="text-xs text-ink-400">
          {formatDate(note.modified_at)}
        </time>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {note.sync_status === 'conflict' && onResolveConflict && (
            <button
              onClick={handleResolveConflict}
              className="p-1.5 text-purple-600 hover:bg-purple-100 rounded transition-colors"
              title="Resolve conflict"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          )}
          <button
            onClick={handleDelete}
            className="p-1.5 text-ink-400 hover:text-accent-coral hover:bg-accent-coral/10 rounded transition-colors"
            title="Delete note"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </footer>

      {/* Conflict indicator */}
      {note.sync_status === 'conflict' && (
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-purple-500 rounded-full animate-pulse-soft" />
      )}
    </article>
  );
}
