'use client';

import { useState, useEffect, useCallback } from 'react';
import { LocalNote, AppState } from '@/app/types';
import * as db from '@/app/lib/db';
import * as sync from '@/app/lib/sync';
import { getUserId, isOnline, setUserId as setApiUserId } from '@/app/lib/supabase';

export function useNotes() {
  const [notes, setNotes] = useState<LocalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>({
    isOnline: true,
    isSyncing: false,
    pendingCount: 0,
    lastSyncTime: null
  });
  const [userId, setUserIdState] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize database and load notes
  useEffect(() => {
    const init = async () => {
      try {
        await db.initDB();

        const storedUserId = getUserId();
        if (storedUserId) {
          setUserIdState(storedUserId);
        }

        setIsInitialized(true);
      } catch (err) {
        setError('Failed to initialize database');
        console.error(err);
      }
    };

    init();
  }, []);

  // Load notes when user ID is set
  useEffect(() => {
    if (!isInitialized || !userId) {
      setLoading(false);
      return;
    }

    const loadNotes = async () => {
      try {
        setLoading(true);
        const localNotes = await db.getAllLocalNotes();
        setNotes(localNotes);

        const pendingCount = await db.getPendingNotesCount();
        setAppState((prev) => ({ ...prev, pendingCount }));

        // Trigger full sync to fetch notes from server
        if (isOnline()) {
          await sync.fullSync();
          // Refresh notes after sync
          const syncedNotes = await db.getAllLocalNotes();
          setNotes(syncedNotes);
        }
      } catch (err) {
        setError('Failed to load notes');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadNotes();
  }, [isInitialized, userId]);

  // Refresh notes helper
  const refreshNotes = useCallback(async () => {
    if (!isInitialized) return;
    try {
      const localNotes = await db.getAllLocalNotes();
      setNotes(localNotes);
      const pendingCount = await db.getPendingNotesCount();
      setAppState((prev) => ({ ...prev, pendingCount }));
    } catch (err) {
      console.error('Failed to refresh notes:', err);
    }
  }, [isInitialized]);

  // Online/offline listener
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateOnlineStatus = () => {
      setAppState((prev) => ({ ...prev, isOnline: isOnline() }));

      if (isOnline() && userId) {
        sync.fullSync().then(() => refreshNotes());
      }
    };

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // Set initial status
    setAppState((prev) => ({ ...prev, isOnline: isOnline() }));

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [userId, refreshNotes]);

  // Sync listener
  useEffect(() => {
    const unsubscribe = sync.addSyncListener((isSyncing, pendingCount) => {
      setAppState((prev) => ({
        ...prev,
        isSyncing,
        pendingCount,
        lastSyncTime: !isSyncing ? new Date().toISOString() : prev.lastSyncTime
      }));

      if (!isSyncing) {
        refreshNotes();
      }
    });

    return unsubscribe;
  }, [refreshNotes]);

  const setUserId = useCallback((newUserId: string) => {
    setApiUserId(newUserId);
    setUserIdState(newUserId);
  }, []);

  const createNote = useCallback(
    async (title: string, content: string): Promise<LocalNote | null> => {
      if (!userId) {
        setError('User ID not set');
        return null;
      }

      try {
        const note = await sync.createNoteOfflineFirst(title, content, userId);
        await refreshNotes();
        return note;
      } catch (err) {
        setError('Failed to create note');
        console.error(err);
        return null;
      }
    },
    [userId, refreshNotes]
  );

  const updateNote = useCallback(
    async (localId: string, updates: { title?: string; content?: string }): Promise<LocalNote | null> => {
      try {
        const note = await sync.updateNoteOfflineFirst(localId, updates);
        await refreshNotes();
        return note;
      } catch (err) {
        setError('Failed to update note');
        console.error(err);
        return null;
      }
    },
    [refreshNotes]
  );

  const deleteNote = useCallback(
    async (localId: string): Promise<boolean> => {
      try {
        const result = await sync.deleteNoteOfflineFirst(localId);
        await refreshNotes();
        return result;
      } catch (err) {
        setError('Failed to delete note');
        console.error(err);
        return false;
      }
    },
    [refreshNotes]
  );

  const getNote = useCallback(async (localId: string): Promise<LocalNote | null> => {
    try {
      return await db.getLocalNote(localId);
    } catch (err) {
      console.error('Failed to get note:', err);
      return null;
    }
  }, []);

  const resolveConflictLocal = useCallback(
    async (localId: string): Promise<boolean> => {
      try {
        await sync.resolveConflictKeepLocal(localId);
        await refreshNotes();
        return true;
      } catch (err) {
        setError('Failed to resolve conflict');
        console.error(err);
        return false;
      }
    },
    [refreshNotes]
  );

  const resolveConflictServer = useCallback(
    async (localId: string): Promise<boolean> => {
      try {
        await sync.resolveConflictKeepServer(localId);
        await refreshNotes();
        return true;
      } catch (err) {
        setError('Failed to resolve conflict');
        console.error(err);
        return false;
      }
    },
    [refreshNotes]
  );

  const triggerSync = useCallback(async () => {
    if (!appState.isOnline) return;
    await sync.fullSync();
    await refreshNotes();
  }, [appState.isOnline, refreshNotes]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      // Clear all local data from IndexedDB
      await db.clearAllLocalData();

      // Clear user ID from API and localStorage
      setApiUserId('');

      // Reset state
      setUserIdState('');
      setNotes([]);
      setAppState({
        isOnline: true,
        isSyncing: false,
        pendingCount: 0,
        lastSyncTime: null
      });
    } catch (err) {
      console.error('Failed to logout:', err);
      setError('Failed to logout');
    }
  }, []);

  return {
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
    refreshNotes,
    clearError,
    logout
  };
}
