/**
 * Header Component
 *
 * Main application header with search and actions.
 */

'use client';

import { VIEW_MODES } from '../constants';
import { AppState, ViewMode } from '../types';
import { SearchBar } from './SearchBar';
import { SyncStatus } from './SyncStatus';

interface HeaderProps {
  appState: AppState;
  viewMode: ViewMode;
  onSync: () => void;
  onSearch: (query: string) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onCreateNote: () => void;
}

export function Header({ appState, viewMode, onSync, onSearch, onViewModeChange, onCreateNote }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-paper-100/95 backdrop-blur-sm border-b border-paper-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Title and sync status */}
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <h1 className="font-display text-2xl font-bold text-ink-900">Notes</h1>
            <SyncStatus appState={appState} onSync={onSync} />
          </div>

          {/* Search and actions */}
          <div className="flex items-center gap-3">
            <div className="flex-1 sm:flex-initial sm:w-64">
              <SearchBar onSearch={onSearch} />
            </div>

            {/* View toggle */}
            <div className="hidden sm:flex items-center border border-paper-300 rounded-lg overflow-hidden">
              <button
                onClick={() => onViewModeChange(VIEW_MODES.GRID)}
                className={`p-2 transition-colors cursor-pointer ${
                  viewMode === VIEW_MODES.GRID ? 'bg-paper-200 text-ink-900' : 'text-ink-500 hover:text-ink-700'
                }`}
                title="Grid view"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                  />
                </svg>
              </button>
              <button
                onClick={() => onViewModeChange(VIEW_MODES.LIST)}
                className={`p-2 transition-colors cursor-pointer ${
                  viewMode === VIEW_MODES.LIST ? 'bg-paper-200 text-ink-900' : 'text-ink-500 hover:text-ink-700'
                }`}
                title="List view"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>

            {/* Create button */}
            <button
              onClick={onCreateNote}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white 
                             bg-accent-navy cursor-pointer hover:bg-ink-800 rounded-lg transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">New Note</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
