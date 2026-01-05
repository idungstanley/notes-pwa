'use client';

import { AppState } from '@/app/types';
import { formatTime } from '../utils/date';

interface SyncStatusProps {
  appState: AppState;
  onSync: () => void;
}

export function SyncStatus({ appState, onSync }: SyncStatusProps) {
  const { isOnline, isSyncing, pendingCount, lastSyncTime } = appState;

  return (
    <div className="flex items-center gap-3 text-sm">
      {/* Online/Offline indicator */}
      <div className="flex items-center gap-1.5">
        <span 
          className={`w-2 h-2 rounded-full ${
            isOnline 
              ? 'bg-accent-sage animate-pulse-soft' 
              : 'bg-accent-coral'
          }`}
        />
        <span className="text-ink-600 font-medium">
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {/* Pending count */}
      {pendingCount > 0 && (
        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-accent-gold/20 rounded-full">
          <svg className="w-3.5 h-3.5 text-accent-coral" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-ink-700 font-medium">
            {pendingCount} pending
          </span>
        </div>
      )}

      {/* Syncing indicator */}
      {isSyncing && (
        <div className="flex items-center gap-1.5 text-accent-navy">
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="font-medium">Syncing...</span>
        </div>
      )}

      {/* Sync button */}
      {isOnline && !isSyncing && (
        <button
          onClick={onSync}
          className="flex items-center cursor-pointer gap-1 px-2 py-1 text-ink-600 hover:text-ink-900 hover:bg-paper-200 rounded transition-colors"
          title={`Last sync: ${formatTime(lastSyncTime)}`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span className="hidden sm:inline">Sync</span>
        </button>
      )}
    </div>
  );
}
