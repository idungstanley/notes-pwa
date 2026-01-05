import { LocalNote, SyncQueueItem } from '@/app/types';
import * as db from './db';
import * as api from './supabase';
import { syncConfig } from './config';
import { OPERATIONS, SYNC_STATUS } from '../constants';

// Generate a unique local ID
export const generateLocalId = (): string => {
  return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Generate a unique sync queue item ID
const generateSyncId = (): string => {
  return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Create a new note (works offline)
export const createNoteOfflineFirst = async (
  title: string,
  content: string,
  userId: string
): Promise<LocalNote> => {
  const now = new Date().toISOString();
  const localId = generateLocalId();

  const localNote: LocalNote = {
    id: '', // Will be assigned by server
    local_id: localId,
    user_id: userId,
    title: title.slice(0, 100),
    content: content.slice(0, 5000),
    created_at: now,
    modified_at: now,
    sync_status: SYNC_STATUS.PENDING,
    pending_operation: OPERATIONS.CREATE,
    version: 1,
  };

  // Save locally first
  await db.saveLocalNote(localNote);

  // Add to sync queue
  const syncItem: SyncQueueItem = {
    id: generateSyncId(),
    operation: OPERATIONS.CREATE,
    note_id: '',
    local_id: localId,
    data: {
      title: localNote.title,
      content: localNote.content,
    },
    timestamp: now,
    retries: 0,
  };
  await db.addToSyncQueue(syncItem);

  // Try to sync immediately if online (don't await to allow background sync)
  if (api.isOnline()) {
    triggerSync().catch(err => console.error('Sync trigger failed:', err));
  }

  return localNote;
};

// Update an existing note (works offline)
export const updateNoteOfflineFirst = async (
  localId: string,
  updates: { title?: string; content?: string; }
): Promise<LocalNote | null> => {
  const note = await db.getLocalNote(localId);
  if (!note) return null;

  const now = new Date().toISOString();

  // Update local note
  if (updates.title !== undefined) {
    note.title = updates.title.slice(0, 100);
  }
  if (updates.content !== undefined) {
    note.content = updates.content.slice(0, 5000);
  }
  note.modified_at = now;
  note.version += 1;

  // Only set to pending if it was previously synced
  if (note.sync_status === SYNC_STATUS.SYNCED) {
    note.sync_status = SYNC_STATUS.PENDING;
    note.pending_operation = OPERATIONS.UPDATE;
  }

  await db.saveLocalNote(note);

  // Add to sync queue if we have a server ID
  if (note.id) {
    const syncItem: SyncQueueItem = {
      id: generateSyncId(),
      operation: OPERATIONS.UPDATE,
      note_id: note.id,
      local_id: localId,
      data: updates,
      timestamp: now,
      retries: 0,
    };
    await db.addToSyncQueue(syncItem);
  }

  // Try to sync immediately if online (don't await to allow background sync)
  if (api.isOnline()) {
    triggerSync().catch(err => console.error('Sync trigger failed:', err));
  }

  return note;
};

// Delete a note (works offline)
export const deleteNoteOfflineFirst = async (localId: string): Promise<boolean> => {
  const note = await db.getLocalNote(localId);
  if (!note) return false;

  const now = new Date().toISOString();

  // If note was never synced (no server ID), just delete locally
  if (!note.id) {
    await db.deleteLocalNotePermanently(localId);
    return true;
  }

  // Mark for deletion
  await db.markNoteForDeletion(localId);

  // Add to sync queue
  const syncItem: SyncQueueItem = {
    id: generateSyncId(),
    operation: OPERATIONS.DELETE,
    note_id: note.id,
    local_id: localId,
    timestamp: now,
    retries: 0,
  };
  await db.addToSyncQueue(syncItem);

  // Try to sync immediately if online (don't await to allow background sync)
  if (api.isOnline()) {
    triggerSync().catch(err => console.error('Sync trigger failed:', err));
  }

  return true;
};

// Process sync queue
let isSyncing = false;
let syncListeners: ((syncing: boolean, pendingCount: number) => void)[] = [];

export const addSyncListener = (listener: (syncing: boolean, pendingCount: number) => void) => {
  syncListeners.push(listener);
  return () => {
    syncListeners = syncListeners.filter(l => l !== listener);
  };
};

const notifySyncListeners = async (syncing: boolean) => {
  const pendingCount = await db.getPendingNotesCount();
  syncListeners.forEach(listener => listener(syncing, pendingCount));
};

export const triggerSync = async (): Promise<void> => {
  if (isSyncing || !api.isOnline()) return;

  isSyncing = true;
  await notifySyncListeners(true);

  try {
    const queue = await db.getSyncQueue();

    for (const item of queue) {
      try {
        await processSyncItem(item);
        await db.removeFromSyncQueue(item.id);
      } catch (error) {
        console.error('Sync item failed:', error);
        // Update retry count but keep in queue
        item.retries += 1;
        item.last_error = error instanceof Error ? error.message : 'Unknown error';

        if (item.retries < (syncConfig.retryLimit as number)) {
          // Reset status back to pending so it can be retried
          await db.updateNoteSyncStatus(item.local_id, 'pending');
          await db.addToSyncQueue(item);
        } else {
          // Mark the note as failed after max retries
          await db.updateNoteSyncStatus(item.local_id, 'failed');
          await db.removeFromSyncQueue(item.id);
        }
      }
    }
  } finally {
    isSyncing = false;
    await notifySyncListeners(false);
  }
};

const processSyncItem = async (item: SyncQueueItem): Promise<void> => {
  switch (item.operation) {
    case OPERATIONS.CREATE: {
      const note = await db.getLocalNote(item.local_id);
      if (!note) return;

      await db.updateNoteSyncStatus(item.local_id, SYNC_STATUS.SYNCING);

      const response = await api.createNote(note.title, note.content);

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.data) {
        // Update local note with server ID
        note.id = response.data.id;
        note.created_at = response.data.created_at;
        note.modified_at = response.data.modified_at;
        note.sync_status = SYNC_STATUS.SYNCED;
        note.pending_operation = undefined;
        await db.saveLocalNote(note);
      }
      break;
    }

    case OPERATIONS.UPDATE: {
      if (!item.note_id || !item.data) return;

      const note = await db.getLocalNote(item.local_id);
      if (!note) return;

      await db.updateNoteSyncStatus(item.local_id, SYNC_STATUS.SYNCING);

      // Check for conflicts first
      const serverNote = await api.fetchNote(item.note_id);

      if (serverNote.data) {
        const serverModified = new Date(serverNote.data.modified_at).getTime();
        const localModified = new Date(note.modified_at).getTime();

        // If server version is newer, we have a conflict
        // Using "last write wins" strategy - local changes take precedence
        // but we could also implement merge or user choice
        if (serverModified > localModified && note.version <= 1) {
          // Server has newer changes, detect conflict
          note.conflict = {
            local_version: { ...note },
            server_version: serverNote.data,
            detected_at: new Date().toISOString(),
          };
          note.sync_status = SYNC_STATUS.CONFLICT;
          await db.saveLocalNote(note);
          return;
        }
      }

      const response = await api.updateNote(item.note_id, item.data);

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.data) {
        note.modified_at = response.data.modified_at;
        note.sync_status = SYNC_STATUS.SYNCED;
        note.pending_operation = undefined;
        note.conflict = undefined;
        await db.saveLocalNote(note);
      }
      break;
    }

    case OPERATIONS.DELETE: {
      if (!item.note_id) return;

      await db.updateNoteSyncStatus(item.local_id, SYNC_STATUS.SYNCING);

      const response = await api.deleteNote(item.note_id);

      if (response.error && response.status !== 404) {
        throw new Error(response.error);
      }

      // Delete locally after successful server delete
      await db.deleteLocalNotePermanently(item.local_id);
      break;
    }
  }
};

// Resolve conflict - keep local version
export const resolveConflictKeepLocal = async (localId: string): Promise<LocalNote | null> => {
  const note = await db.getLocalNote(localId);
  if (!note || !note.conflict) return null;

  note.sync_status = SYNC_STATUS.PENDING;
  note.pending_operation = OPERATIONS.UPDATE;
  note.conflict = undefined;
  note.version += 1;

  await db.saveLocalNote(note);

  // Add to sync queue
  const syncItem: SyncQueueItem = {
    id: generateSyncId(),
    operation: OPERATIONS.UPDATE,
    note_id: note.id,
    local_id: localId,
    data: { title: note.title, content: note.content },
    timestamp: new Date().toISOString(),
    retries: 0,
  };
  await db.addToSyncQueue(syncItem);

  if (api.isOnline()) {
    triggerSync().catch(err => console.error('Sync trigger failed:', err));
  }

  return note;
};

// Resolve conflict - keep server version
export const resolveConflictKeepServer = async (localId: string): Promise<LocalNote | null> => {
  const note = await db.getLocalNote(localId);
  if (!note || !note.conflict) return null;

  const serverVersion = note.conflict.server_version;

  note.title = serverVersion.title;
  note.content = serverVersion.content;
  note.modified_at = serverVersion.modified_at;
  note.sync_status = SYNC_STATUS.SYNCED;
  note.pending_operation = undefined;
  note.conflict = undefined;
  note.version += 1;

  await db.saveLocalNote(note);

  return note;
};

// Full sync - fetch all notes from server and merge with local
export const fullSync = async (): Promise<void> => {
  if (!api.isOnline()) return;

  const response = await api.fetchAllNotes();
  if (response.error || !response.data) return;

  const serverNotes = response.data;
  const localNotes = await db.getAllLocalNotes();

  // Create a map of server notes by ID
  const serverNotesMap = new Map(serverNotes.map(n => [n.id, n]));

  // Update local notes with server data (if not pending)
  for (const localNote of localNotes) {
    if (!localNote.id) continue; // Skip notes without server ID

    const serverNote = serverNotesMap.get(localNote.id);

    if (!serverNote) {
      // Note was deleted on server
      if (localNote.sync_status === 'synced') {
        await db.deleteLocalNotePermanently(localNote.local_id);
      }
      continue;
    }

    // Only update if local is synced (no pending changes)
    if (localNote.sync_status === 'synced') {
      localNote.title = serverNote.title;
      localNote.content = serverNote.content;
      localNote.modified_at = serverNote.modified_at;
      await db.saveLocalNote(localNote);
    }

    serverNotesMap.delete(localNote.id);
  }

  // Add new notes from server
  for (const [, serverNote] of serverNotesMap) {
    const localNote: LocalNote = {
      ...serverNote,
      local_id: generateLocalId(),
      sync_status: SYNC_STATUS.SYNCED,
      version: 1,
    };
    await db.saveLocalNote(localNote);
  }

  // Process pending items
  await triggerSync();
};

// Register for background sync
export const registerBackgroundSync = async (): Promise<boolean> => {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.sync.register('sync-notes');
      return true;
    } catch (error) {
      console.error('Background sync registration failed:', error);
      return false;
    }
  }
  return false;
};
