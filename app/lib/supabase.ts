import { Note, ApiResponse } from '@/app/types';
import { supabaseConfig } from './config';
import { ERROR_MESSAGES, STORAGE_KEYS } from '../constants';

// User ID - should be set by the user
let USER_ID = '';

export const setUserId = (userId: string) => {
  USER_ID = userId;
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
  }
};

export const getUserId = (): string => {
  if (USER_ID) return USER_ID;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.USER_ID);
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
    'apikey': supabaseConfig.anonKey!,
    'Authorization': `Bearer ${supabaseConfig.anonKey}`,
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
    return { data: null, error: ERROR_MESSAGES.USER_ID_REQUIRED, status: 400 };
  }

  try {
    const response = await fetch(
      `${supabaseConfig.url}/notes?user_id=eq.${encodeUserId(userId)}&order=created_at.desc`,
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
      error: error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR, 
      status: 0 
    };
  }
};

// Fetch a single note by ID
export const fetchNote = async (noteId: string): Promise<ApiResponse<Note>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: ERROR_MESSAGES.USER_ID_REQUIRED, status: 400 };
  }

  try {
    const response = await fetch(
      `${supabaseConfig.url}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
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
      error: error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR, 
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
    return { data: null, error: ERROR_MESSAGES.USER_ID_REQUIRED, status: 400 };
  }

  try {
    const response = await fetch(`${supabaseConfig.url}/notes`, {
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
      error: error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR, 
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
    return { data: null, error: ERROR_MESSAGES.USER_ID_REQUIRED, status: 400 };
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
      `${supabaseConfig.url}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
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
      error: error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR, 
      status: 0 
    };
  }
};

// Delete a note
export const deleteNote = async (noteId: string): Promise<ApiResponse<null>> => {
  const userId = getUserId();
  if (!userId) {
    return { data: null, error: ERROR_MESSAGES.USER_ID_REQUIRED, status: 400 };
  }

  try {
    const response = await fetch(
      `${supabaseConfig.url}/notes?id=eq.${noteId}&user_id=eq.${encodeUserId(userId)}`,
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
      error: error instanceof Error ? error.message : ERROR_MESSAGES.NETWORK_ERROR, 
      status: 0 
    };
  }
};

// Check if online
export const isOnline = (): boolean => {
  if (typeof window === 'undefined') return true;
  return navigator.onLine;
};
