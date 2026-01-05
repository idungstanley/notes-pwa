'use client';

import { useState } from 'react';

interface UserIdModalProps {
  onSubmit: (userId: string) => void;
}

export function UserIdModal({ onSubmit }: UserIdModalProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    onSubmit(email.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-paper-50 rounded-xl shadow-elevated overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="px-6 py-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-accent-sage/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-accent-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-900 mb-2">
            Welcome to Notes
          </h1>
          <p className="text-ink-600">
            Enter your email address to get started. This will be used to sync your notes.
          </p>
        </div>

        {/* Form */}
        <div className="px-6 pb-6">
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="email" className="block text-sm font-medium text-ink-700 mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
                className="w-full px-4 py-3 text-ink-900 bg-white border border-paper-300 rounded-lg 
                         focus:outline-none focus:ring-2 focus:ring-accent-sage/50 focus:border-accent-sage
                         placeholder:text-ink-400 transition-colors"
                autoFocus
              />
              {error && (
                <p className="mt-2 text-sm text-accent-coral">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full px-5 py-3 text-sm font-semibold text-white bg-accent-navy 
                       hover:bg-ink-800 rounded-lg transition-colors"
            >
              Get Started
            </button>
          </form>

          <p className="mt-4 text-xs text-center text-ink-400">
            Your notes will be stored locally and synced when online.
          </p>
        </div>
      </div>
    </div>
  );
}
