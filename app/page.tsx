/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useCallback, useEffect } from 'react';
import { useNotes } from '@/app/hooks/useNotes';
import { LocalNote, ViewMode } from '@/app/types';
import { SyncStatus } from '@/app/components/SyncStatus';
import { NoteCard } from '@/app/components/NoteCard';
import { NoteEditor } from '@/app/components/NoteEditor';
import { UserIdModal } from '@/app/components/modals/UserIdModal';
import { SearchBar } from '@/app/components/SearchBar';
import { EmptyState } from '@/app/components/EmptyState';
import { Toast, ToastType } from '@/app/components/Toast';
import { ConfirmModal } from '@/app/components/modals/ConfirmModal';
import { STORAGE_KEYS, SUCCESS_MESSAGES, VIEW_MODES } from './constants';
import { Header } from './components/Header';
import { setStorageItem } from './utils/localStorage';

export default function Home() {
  const {
    notes,
    loading,
    error,
    appState,
    userId,
    isInitialized,
    setUserId,
    createNote,
    updateNote,
    deleteNote,
    getNote,
    resolveConflictLocal,
    resolveConflictServer,
    triggerSync,
    clearError,
    logout
  } = useNotes();

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<LocalNote | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(VIEW_MODES.GRID);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Register service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(
        (registration) => {
          console.log('Service Worker registered:', registration.scope);
        },
        (error) => {
          console.error('Service Worker registration failed:', error);
        }
      );
    }
  }, []);

  // Show error toast when error occurs
  useEffect(() => {
    if (error) {
      setToast({ message: error, type: 'error' });
      clearError();
    }
  }, [error, clearError]);

  // Filter notes based on search query
  const filteredNotes = notes.filter((note) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query);
  });

  const handleCreateNote = () => {
    setEditingNote(null);
    setIsEditorOpen(true);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    setStorageItem(STORAGE_KEYS.VIEW_MODE, mode);
  };

  const handleEditNote = async (note: LocalNote) => {
    const freshNote = await getNote(note.local_id);
    setEditingNote(freshNote);
    setIsEditorOpen(true);
  };

  const handleSaveNote = async (title: string, content: string) => {
    if (editingNote) {
      await updateNote(editingNote.local_id, { title, content });
      setToast({ message: SUCCESS_MESSAGES.NOTE_UPDATED, type: 'success' });
    } else {
      await createNote(title, content);
      setToast({ message: SUCCESS_MESSAGES.NOTE_CREATED, type: 'success' });
    }
  };

  const handleDeleteNote = async (localId: string) => {
    await deleteNote(localId);
    setToast({ message: SUCCESS_MESSAGES.NOTE_DELETED, type: 'success' });
  };

  const handleResolveConflict = (localId: string) => {
    const note = notes.find((n) => n.local_id === localId);
    if (note) {
      setEditingNote(note);
      setIsEditorOpen(true);
    }
  };

  const handleResolveConflictLocal = async () => {
    if (editingNote) {
      await resolveConflictLocal(editingNote.local_id);
      setToast({ message: SUCCESS_MESSAGES.CONFLICT_RESOLVED, type: 'success' });
      setIsEditorOpen(false);
      setEditingNote(null);
    }
  };

  const handleResolveConflictServer = async () => {
    if (editingNote) {
      await resolveConflictServer(editingNote.local_id);
      setToast({ message: SUCCESS_MESSAGES.CONFLICT_RESOLVED, type: 'success' });
      setIsEditorOpen(false);
      setEditingNote(null);
    }
  };

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setIsLogoutModalOpen(false);
      setToast({ message: 'Logged out successfully', type: 'success' });
    } catch (err) {
      console.error('Logout error:', err);
      setToast({ message: 'Failed to logout', type: 'error' });
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Show loading state
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <svg className="w-8 h-8 text-accent-navy animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-ink-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show user ID modal if not set
  if (!userId) {
    return <UserIdModal onSubmit={setUserId} />;
  }

  return (
    <main className="min-h-screen safe-top safe-bottom">
      {/* Header */}
      <Header
        appState={appState}
        viewMode={viewMode}
        onSync={triggerSync}
        onSearch={handleSearch}
        onViewModeChange={handleViewModeChange}
        onCreateNote={handleCreateNote}
      />

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 mb-14">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <svg className="w-8 h-8 text-accent-navy animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : filteredNotes.length === 0 ? (
          searchQuery ? (
            <EmptyState
              icon="search"
              title="No notes found"
              description={`No notes match "${searchQuery}". Try a different search term.`}
            />
          ) : (
            <EmptyState
              icon="notes"
              title="No notes yet"
              description="Create your first note to get started. Notes work offline and sync automatically when you're online."
              action={{
                label: 'Create Note',
                onClick: handleCreateNote
              }}
            />
          )
        ) : (
          <div
            className={
              viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'flex flex-col gap-3'
            }
          >
            {filteredNotes.map((note) => (
              <NoteCard
                key={note.local_id}
                note={note}
                onEdit={handleEditNote}
                onDelete={handleDeleteNote}
                onResolveConflict={handleResolveConflict}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating action button for mobile */}
      <button
        onClick={handleCreateNote}
        className="fixed sm:hidden bottom-10 right-6 w-14 h-14 flex items-center justify-center 
                 text-white bg-accent-navy hover:bg-ink-800 rounded-full shadow-elevated 
                 transition-colors z-30"
        aria-label="Create new note"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {/* Note editor modal */}
      {isEditorOpen && (
        <NoteEditor
          note={editingNote}
          onSave={handleSaveNote}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingNote(null);
          }}
          onResolveConflictLocal={handleResolveConflictLocal}
          onResolveConflictServer={handleResolveConflictServer}
        />
      )}

      {/* Toast notification */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Logout confirmation modal */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Log Out"
        message="Are you sure you want to log out? All local data will be cleared."
        confirmText="Log Out"
        cancelText="Cancel"
        variant="warning"
        isLoading={isLoggingOut}
        onConfirm={handleLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />

      {/* User info footer */}
      <footer className="fixed bottom-0 left-0 right-0 py-2 px-4 bg-paper-100/95 backdrop-blur-sm border-t border-paper-300">
        <div className="flex items-center justify-center gap-3 max-w-6xl mx-auto">
          <p className="text-xs text-ink-400 truncate">Signed in as {userId}</p>
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="text-xs text-ink-500 hover:text-accent-coral cursor-pointer transition-colors underline"
            aria-label="Log out"
          >
            Log out
          </button>
        </div>
      </footer>
    </main>
  );
}
