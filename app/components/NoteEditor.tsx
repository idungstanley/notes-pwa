'use client';

import { useState, useEffect, useCallback } from 'react';
import { LocalNote } from '@/app/types';
import { Button } from './Button';

interface NoteEditorProps {
  note?: LocalNote | null;
  onSave: (title: string, content: string) => Promise<void>;
  onClose: () => void;
  onResolveConflictLocal?: () => void;
  onResolveConflictServer?: () => void;
}

export function NoteEditor({
  note,
  onSave,
  onClose,
  onResolveConflictLocal,
  onResolveConflictServer
}: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const isEditing = !!note;
  const hasConflict = note?.sync_status === 'conflict';

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setHasChanges(false);
    }
  }, [note]);

  useEffect(() => {
    if (note) {
      setHasChanges(title !== note.title || content !== note.content);
    } else {
      setHasChanges(title.trim() !== '' || content.trim() !== '');
    }
  }, [title, content, note]);

  const handleSave = async () => {
    if (!title.trim()) {
      alert('Please enter a title');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(title.trim(), content.trim());
      onClose();
    } catch (error) {
      console.error('Failed to save note:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (hasChanges) {
      if (confirm('You have unsaved changes. Are you sure you want to close?')) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    },
    [hasChanges, title, content]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] bg-paper-50 rounded-xl shadow-elevated overflow-hidden flex flex-col animate-slide-up">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-paper-300">
          <h2 className="font-display text-xl font-semibold text-ink-900">{isEditing ? 'Edit Note' : 'New Note'}</h2>
          <div className="flex items-center gap-2">
            {hasChanges && <span className="text-xs text-ink-500 italic">Unsaved changes</span>}
            <Button variant="ghost" onClick={handleClose}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          </div>
        </header>

        {/* Conflict banner */}
        {hasConflict && note?.conflict && (
          <div className="px-6 py-3 bg-purple-50 border-b border-purple-200">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-purple-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-purple-800">Conflict detected</p>
                <p className="text-xs text-purple-600 mt-1">
                  This note was modified both locally and on the server. Choose which version to keep.
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={onResolveConflictLocal}
                    className="px-3 py-1.5 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                  >
                    Keep Local
                  </button>
                  <button
                    onClick={onResolveConflictServer}
                    className="px-3 py-1.5 text-sm font-medium text-purple-700 bg-purple-100 hover:bg-purple-200 rounded-lg transition-colors"
                  >
                    Keep Server
                  </button>
                </div>
                {/* Server version preview */}
                <details className="mt-3">
                  <summary className="text-xs text-purple-600 cursor-pointer hover:text-purple-800">
                    View server version
                  </summary>
                  <div className="mt-2 p-3 bg-white rounded border border-purple-200">
                    <p className="text-sm font-medium text-ink-900">{note.conflict.server_version.title}</p>
                    <p className="text-xs text-ink-600 mt-1 line-clamp-3">{note.conflict.server_version.content}</p>
                  </div>
                </details>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Title input */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-ink-700 mb-1.5">
              Title
              <span className="text-ink-400 font-normal ml-1">({title.length}/100)</span>
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 100))}
              placeholder="Give your note a title..."
              className="w-full px-4 py-3 text-ink-900 bg-white border border-paper-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-accent-sage/50 focus:border-accent-sage
                       placeholder:text-ink-400 transition-colors"
              autoFocus
            />
          </div>

          {/* Content textarea */}
          <div className="flex-1">
            <label htmlFor="content" className="block text-sm font-medium text-ink-700 mb-1.5">
              Content
              <span className="text-ink-400 font-normal ml-1">({content.length}/5000)</span>
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value.slice(0, 5000))}
              placeholder="Write your note here..."
              rows={12}
              className="w-full px-4 py-3 text-ink-900 bg-white border border-paper-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-accent-sage/50 focus:border-accent-sage
                       placeholder:text-ink-400 resize-none transition-colors font-body leading-relaxed"
            />
          </div>
        </div>

        {/* Footer */}
        <footer className="px-6 py-4 border-t border-paper-300 bg-paper-100">
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-400">
              {isEditing && note ? (
                <>Last modified: {new Date(note.modified_at).toLocaleString()}</>
              ) : (
                <>Press ⌘S to save</>
              )}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                isLoading={isSaving}
                disabled={!title.trim()}
                leftIcon={
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                }
              >
                Save Note
              </Button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
