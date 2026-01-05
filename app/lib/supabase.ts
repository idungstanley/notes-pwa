import { Note, ApiResponse } from '@/app/types';

const SUPABASE_URL = 'https://scwaxiuduzyziuyjfwda.supabase.co/rest/v1';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjd2F4aXVkdXp5eml1eWpmd2RhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcxMTk0NTUsImV4cCI6MjA4MjY5NTQ1NX0.W7LMDb-a_bN153TyJgNU0zpT8O6jPIC8ysfOOHSe0h0';

// User ID - should be set by the user
let USER_ID = '';

export const setUserId = (userId: string) => {
  USER_ID = userId;
  if (typeof window !== 'undefined') {
    localStorage.setItem('notes_pwa_user_id', userId);
  }
};

export const getUserId = (): string => {
  if (USER_ID) return USER_ID;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('notes_pwa_user_id');
    if (stored) {
      USER_ID = stored;
      return stored;
    }
  }
  return '';
};

// Base headers for all requests
const getHeaders = (includePrefer = false): HeadersInit => {
  const headers: HeadersInit = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  };
  
  if (includePrefer) {
    headers['Prefer'] = 'return=representation';
  }
  
  return headers;
};

// Encode user ID for URL (handles @ and . in email)
const encodeUserId = (userId: string): string => {
  return encodeURIComponent(userId);
};

// Fetch all notes for the user
export const fetchAllNotes = async (): Promise<ApiResponse<Note[]>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: 'User ID not set', status: 400 };
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/notes?user_id=eq.${encodeUserId(userId)}&order=created_at.desc`,
      {
        method: 'GET',
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText, status: response.status };
    }

    const data = await response.json();
    return { data, error: null, status: response.status };
  } catch (error) {
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'Network error', 
      status: 0 
    };
  }
};

// Fetch a single note by ID
export const fetchNote = async (noteId: string): Promise<ApiResponse<Note>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: 'User ID not set', status: 400 };
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
      {
        method: 'GET',
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText, status: response.status };
    }

    const data = await response.json();
    return { data: data[0] || null, error: null, status: response.status };
  } catch (error) {
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'Network error', 
      status: 0 
    };
  }
};

// Create a new note
export const createNote = async (
  title: string, 
  content: string
): Promise<ApiResponse<Note>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: 'User ID not set', status: 400 };
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/notes`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({
        user_id: userId,
        title: title.slice(0, 100), // Enforce max length
        content: content.slice(0, 5000), // Enforce max length
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText, status: response.status };
    }

    const data = await response.json();
    return { data: data[0], error: null, status: response.status };
  } catch (error) {
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'Network error', 
      status: 0 
    };
  }
};

// Update an existing note
export const updateNote = async (
  noteId: string,
  updates: { title?: string; content?: string }
): Promise<ApiResponse<Note>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: 'User ID not set', status: 400 };
  }

  const updateData: Record<string, string> = {
    modified_at: new Date().toISOString(),
  };
  
  if (updates.title !== undefined) {
    updateData.title = updates.title.slice(0, 100);
  }
  if (updates.content !== undefined) {
    updateData.content = updates.content.slice(0, 5000);
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
      {
        method: 'PATCH',
        headers: getHeaders(true),
        body: JSON.stringify(updateData),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText, status: response.status };
    }

    const data = await response.json();
    return { data: data[0], error: null, status: response.status };
  } catch (error) {
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'Network error', 
      status: 0 
    };
  }
};

// Delete a note
export const deleteNote = async (noteId: string): Promise<ApiResponse<null>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: 'User ID not set', status: 400 };
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return { data: null, error: errorText, status: response.status };
    }

    return { data: null, error: null, status: response.status };
  } catch (error) {
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'Network error', 
      status: 0 
    };
  }
};

// Check if online
export const isOnline = (): boolean => {
  if (typeof window === 'undefined') return true;
  return navigator.onLine;
};
