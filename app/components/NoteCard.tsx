'use client';

import { LocalNote } from '@/app/types';
import { formatDate } from '../utils/date';
import { DeleteConfirmModal } from './modals/ConfirmModal';
import { useState } from 'react';
import { SyncStatusBadge } from './SyncStatusBadge';

interface NoteCardProps {
  note: LocalNote;
  onEdit: (note: LocalNote) => void;
  onDelete: (localId: string) => void;
  onResolveConflict?: (localId: string) => void;
}

export function NoteCard({ note, onEdit, onDelete, onResolveConflict }: NoteCardProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(note.local_id);
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Failed to delete note:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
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
      <p className="text-ink-600 text-sm leading-relaxed line-clamp-3 mb-4">{contentPreview || 'No content'}</p>

      {/* Footer */}
      <footer className="flex items-center justify-between">
        <time className="text-xs text-ink-400">{formatDate(note.modified_at)}</time>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {note.sync_status === 'conflict' && onResolveConflict && (
            <button
              onClick={handleResolveConflict}
              className="p-1.5 text-purple-600 hover:bg-purple-100 rounded transition-colors"
              title="Resolve conflict"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>
          )}
          <button
            onClick={handleDelete}
            className="p-1.5 text-ink-400 cursor-pointer hover:text-accent-coral hover:bg-accent-coral/10 rounded transition-colors"
            title="Delete note"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </footer>

      {/* Conflict indicator */}
      {note.sync_status === 'conflict' && (
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-purple-500 rounded-full animate-pulse-soft" />
      )}

      {/* Delete confirmation modal */}
      <DeleteConfirmModal
        isOpen={showDeleteModal}
        itemName={note.title || 'Untitled note'}
        itemType="note"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </article>
  );
}
