/**
 * Application Constants
 * 
 * All magic numbers, strings, and configuration values in one place.
 * Makes the codebase easier to maintain and understand.
 */

export const DB_CONFIG = {
  NAME: 'NotesOfflineDB',
  VERSION: 1,
  STORES: {
    NOTES: 'notes',
    SYNC_QUEUE: 'syncQueue',
    SETTINGS: 'settings',
  },
} as const;

export const NOTE_LIMITS = {
  TITLE_MAX_LENGTH: 100,
  CONTENT_MAX_LENGTH: 5000,
  TITLE_MIN_LENGTH: 1,
} as const;

export const SYNC = {
  QUEUE_TAG: 'sync-notes',
  MAX_RETRIES: 5,
  RETRY_DELAY_MS: 1000,
  DEBOUNCE_MS: 500,
} as const;

export const APP_NAME = "Notes PWA";
export const SYNC_RETRY_LIMIT = 5;
export const SYNC_RETRY_DELAY_MS = 1000;

export const STORAGE_KEYS = {
  USER_ID: 'notes_pwa_user_id',
  THEME: 'notes_pwa_theme',
  VIEW_MODE: 'notes_pwa_view_mode',
  LAST_SYNC: 'notes_pwa_last_sync',
} as const;

export const UI = {
  TOAST_DURATION_MS: 4000,
  ANIMATION_DURATION_MS: 300,
  SEARCH_DEBOUNCE_MS: 200,
  MODAL_Z_INDEX: 50,
  TOAST_Z_INDEX: 60,
} as const;

export const SYNC_STATUS = {
  SYNCED: 'synced',
  SYNCING: 'syncing',
  PENDING: 'pending',
  FAILED: 'failed',
  CONFLICT: 'conflict',
} as const;

export const OPERATIONS = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
} as const;

export const VIEW_MODES = {
  GRID: 'grid',
  LIST: 'list',
} as const;


export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Changes will sync when online.',
  USER_ID_REQUIRED: 'Please enter your email to continue.',
  TITLE_REQUIRED: 'Title is required.',
  TITLE_TOO_LONG: `Title must be ${NOTE_LIMITS.TITLE_MAX_LENGTH} characters or less.`,
  CONTENT_TOO_LONG: `Content must be ${NOTE_LIMITS.CONTENT_MAX_LENGTH} characters or less.`,
  DB_ERROR: 'Database error. Please refresh the page.',
} as const;

export const SUCCESS_MESSAGES = {
  NOTE_CREATED: 'Note created successfully',
  NOTE_UPDATED: 'Note updated successfully',
  NOTE_DELETED: 'Note deleted successfully',
  SYNC_COMPLETE: 'All changes synced',
  CONFLICT_RESOLVED: 'Conflict resolved',
} as const;

