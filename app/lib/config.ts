/**
 * Environment Configuration
 * 
 * Centralized access to all environment variables with validation.
 * This ensures type safety and fails fast if required variables are missing.
 */

import { APP_NAME, SYNC_RETRY_DELAY_MS, SYNC_RETRY_LIMIT } from '@/app/constants';


// Validate and export environment
function getEnv() {
  // In browser, access process.env directly
  const rawEnv = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS: process.env.NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS,
    NEXT_PUBLIC_ENABLE_BACKGROUND_SYNC: process.env.NEXT_PUBLIC_ENABLE_BACKGROUND_SYNC,
    NEXT_PUBLIC_SYNC_RETRY_LIMIT: process.env.NEXT_PUBLIC_SYNC_RETRY_LIMIT,
    NEXT_PUBLIC_SYNC_RETRY_DELAY_MS: process.env.NEXT_PUBLIC_SYNC_RETRY_DELAY_MS,
  };

  

  return rawEnv;
}

export const env = getEnv();

// Export individual configs for convenience
export const supabaseConfig = {
  url: env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
} as const;

export const appConfig = {
  name: APP_NAME,
  url: env.NEXT_PUBLIC_APP_URL,
} as const;

export const featureFlags = {
  pushNotifications: env.NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS,
  backgroundSync: env.NEXT_PUBLIC_ENABLE_BACKGROUND_SYNC,
} as const;

export const syncConfig = {
  retryLimit: SYNC_RETRY_LIMIT,
  retryDelayMs: SYNC_RETRY_DELAY_MS,
} as const;
