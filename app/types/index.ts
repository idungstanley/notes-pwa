import { ValueOf } from "next/dist/shared/lib/constants";
import { VIEW_MODES } from "../constants";

// API response types
export interface ApiResponse<T> {
    data: T | null;
    error: string | null;
    status: number;
}

// Supabase configuration
export interface SupabaseConfig {
    url: string;
    anonKey: string;
    userId: string;
}

// App state for online/offline status
export interface AppState {
    isOnline: boolean;
    isSyncing: boolean;
    pendingCount: number;
    lastSyncTime: string | null;
}

// Note data model as specified in the assessment
export interface Note {
    id: string;
    user_id: string;
    title: string;
    content: string;
    created_at: string;
    modified_at: string;
}

export type SyncStatus = 'synced' | 'syncing' | 'pending' | 'failed' | 'conflict';
export type ViewMode = ValueOf<typeof VIEW_MODES>;


export type PendingOperation = 'create' | 'update' | 'delete';


export interface ConflictData {
    local_version: LocalNote;
    server_version: Note;
    detected_at: string;
}

// Local note with sync metadata
export interface LocalNote extends Note {
    local_id: string; // For notes created offline before server assigns ID
    sync_status: SyncStatus;
    pending_operation?: PendingOperation;
    conflict?: ConflictData;
    version: number;
}

// Sync queue item for background sync
export interface SyncQueueItem {
    id: string;
    operation: PendingOperation;
    note_id: string;
    local_id: string;
    data?: Partial<Note>;
    timestamp: string;
    retries: number;
    last_error?: string;
}