'use client';

import { useState, useEffect, useRef } from 'react';
import { UI } from '../constants';

interface SearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}

export function SearchBar({ onSearch, placeholder = 'Search notes...' }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      onSearch(query);
    }, UI.SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(handler);
  }, [query, onSearch]);

  // Keyboard shortcut to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative flex items-center transition-all duration-200">
      {/* Search icon */}
      <svg
        className={`absolute left-3 w-4 h-4 transition-colors ${isFocused ? 'text-accent-sage' : 'text-ink-400'}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className="w-full pl-10 pr-20 py-2.5 text-sm text-ink-900 bg-white border border-paper-300 rounded-lg focus:outline-none! focus:ring-2 ring-accent-sage/50 placeholder:text-ink-400 transition-colors"
      />

      {/* Right side - clear button or keyboard hint */}
      <div className="absolute right-3 flex items-center gap-2">
        {query ? (
          <button
            onClick={handleClear}
            className="p-1 text-ink-400 cursor-pointer hover:text-ink-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-xs text-ink-400 bg-paper-100 border border-paper-300 rounded">
            <span className="text-xs">⌘</span>K
          </kbd>
        )}
      </div>
    </div>
  );
}
