import { LocalNote, SyncQueueItem, SyncStatus } from '@/app/types';

const DB_NAME = 'NotesOfflineDB';
const DB_VERSION = 1;

// Store names
const NOTES_STORE = 'notes';
const SYNC_QUEUE_STORE = 'syncQueue';

let db: IDBDatabase | null = null;

// Initialize the database
export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open database'));
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      // Create notes store with indexes
      if (!database.objectStoreNames.contains(NOTES_STORE)) {
        const notesStore = database.createObjectStore(NOTES_STORE, { keyPath: 'local_id' });
        notesStore.createIndex('id', 'id', { unique: false }); // Server ID
        notesStore.createIndex('sync_status', 'sync_status', { unique: false });
        notesStore.createIndex('created_at', 'created_at', { unique: false });
        notesStore.createIndex('modified_at', 'modified_at', { unique: false });
      }

      // Create sync queue store
      if (!database.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
        const syncStore = database.createObjectStore(SYNC_QUEUE_STORE, { keyPath: 'id' });
        syncStore.createIndex('note_id', 'note_id', { unique: false });
        syncStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
};

// Get all notes from local database
export const getAllLocalNotes = async (): Promise<LocalNote[]> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readonly');
    const store = transaction.objectStore(NOTES_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      // Filter out notes marked for deletion and sort by created_at desc
      const notes = request.result
        .filter((note: LocalNote) => note.pending_operation !== 'delete')
        .sort((a: LocalNote, b: LocalNote) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      resolve(notes);
    };

    request.onerror = () => {
      reject(new Error('Failed to get notes'));
    };
  });
};

// Get a single note by local_id
export const getLocalNote = async (localId: string): Promise<LocalNote | null> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readonly');
    const store = transaction.objectStore(NOTES_STORE);
    const request = store.get(localId);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(new Error('Failed to get note'));
    };
  });
};

// Get note by server ID
export const getLocalNoteByServerId = async (serverId: string): Promise<LocalNote | null> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readonly');
    const store = transaction.objectStore(NOTES_STORE);
    const index = store.index('id');
    const request = index.get(serverId);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(new Error('Failed to get note by server ID'));
    };
  });
};

// Save or update a note locally
export const saveLocalNote = async (note: LocalNote): Promise<LocalNote> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readwrite');
    const store = transaction.objectStore(NOTES_STORE);
    const request = store.put(note);

    request.onsuccess = () => {
      resolve(note);
    };

    request.onerror = () => {
      reject(new Error('Failed to save note'));
    };
  });
};

// Delete a note from local database permanently
export const deleteLocalNotePermanently = async (localId: string): Promise<void> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readwrite');
    const store = transaction.objectStore(NOTES_STORE);
    const request = store.delete(localId);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to delete note'));
    };
  });
};

// Mark a note for deletion (soft delete until synced)
export const markNoteForDeletion = async (localId: string): Promise<LocalNote | null> => {
  const note = await getLocalNote(localId);
  if (!note) return null;

  note.pending_operation = 'delete';
  note.sync_status = 'pending';
  
  return saveLocalNote(note);
};

// Update note sync status
export const updateNoteSyncStatus = async (
  localId: string, 
  status: SyncStatus,
  serverId?: string
): Promise<LocalNote | null> => {
  const note = await getLocalNote(localId);
  if (!note) return null;

  note.sync_status = status;
  if (serverId) {
    note.id = serverId;
  }
  if (status === 'synced') {
    note.pending_operation = undefined;
  }
  
  return saveLocalNote(note);
};

// Get pending notes count
export const getPendingNotesCount = async (): Promise<number> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readonly');
    const store = transaction.objectStore(NOTES_STORE);
    const index = store.index('sync_status');
    const request = index.count(IDBKeyRange.only('pending'));

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(new Error('Failed to count pending notes'));
    };
  });
};

// Get all notes with pending status
export const getPendingNotes = async (): Promise<LocalNote[]> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(NOTES_STORE, 'readonly');
    const store = transaction.objectStore(NOTES_STORE);
    const index = store.index('sync_status');
    const request = index.getAll(IDBKeyRange.only('pending'));

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(new Error('Failed to get pending notes'));
    };
  });
};

// Sync queue operations
export const addToSyncQueue = async (item: SyncQueueItem): Promise<void> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_QUEUE_STORE, 'readwrite');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.put(item);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to add to sync queue'));
    };
  });
};

export const getSyncQueue = async (): Promise<SyncQueueItem[]> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_QUEUE_STORE, 'readonly');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      // Sort by timestamp ascending (oldest first)
      const items = request.result.sort((a: SyncQueueItem, b: SyncQueueItem) => 
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      resolve(items);
    };

    request.onerror = () => {
      reject(new Error('Failed to get sync queue'));
    };
  });
};

export const removeFromSyncQueue = async (id: string): Promise<void> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_QUEUE_STORE, 'readwrite');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to remove from sync queue'));
    };
  });
};

export const clearSyncQueue = async (): Promise<void> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SYNC_QUEUE_STORE, 'readwrite');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.clear();

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to clear sync queue'));
    };
  });
};

// Clear all local data (for testing/reset)
export const clearAllLocalData = async (): Promise<void> => {
  const database = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([NOTES_STORE, SYNC_QUEUE_STORE], 'readwrite');
    
    transaction.objectStore(NOTES_STORE).clear();
    transaction.objectStore(SYNC_QUEUE_STORE).clear();

    transaction.oncomplete = () => {
      resolve();
    };

    transaction.onerror = () => {
      reject(new Error('Failed to clear local data'));
    };
  });
};
