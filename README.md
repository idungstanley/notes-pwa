# Notes PWA - Offline-First Note Taking Application

An offline-first Progressive Web App (PWA) for note-taking built with Next.js, TypeScript, and Supabase. The application functions seamlessly without internet connectivity and automatically synchronizes data when the connection is restored.

## Features

### Core Functionality
- **Create Notes**: Add new notes with title and content
- **View Notes**: Display all notes in a responsive grid or list view
- **Edit Notes**: Modify existing notes with real-time updates
- **Delete Notes**: Remove notes with confirmation dialog
- **Timestamps**: Track creation and modification times for each note
- **Search**: Filter notes by title or content

### Offline-First Capabilities
- **Complete Offline Support**: All CRUD operations work without internet
- **Persistent Storage**: Data persists in IndexedDB across browser sessions
- **Automatic Sync**: Changes sync automatically when online
- **Background Sync API**: Failed operations are retried automatically
- **Sync Status Display**: Clear indicators for synced, syncing, pending, and failed states

### PWA Features
- **Installable**: Add to home screen on mobile and desktop
- **Service Worker**: Caches assets for offline access
- **Responsive Design**: Works on mobile, tablet, and desktop
- **Fast Loading**: Optimized performance with caching strategies

## 🏗️ Technical Architecture

### Technology Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Supabase REST API
- **Local Storage**: IndexedDB
- **PWA**: Service Worker + Web App Manifest

### Offline-First Strategy

The application implements an offline-first architecture:

1. **Local-First Data**: All data operations first update IndexedDB
2. **Sync Queue**: Pending operations are queued for synchronization
3. **Background Sync**: Service Worker handles sync when online
4. **Conflict Resolution**: Implements "Last Write Wins" with user choice option

### Conflict Resolution Strategy

When the same note is modified both locally and on the server:

1. **Detection**: The app compares `modified_at` timestamps during sync
2. **User Choice**: Users can choose to keep either the local or server version
3. **Visual Indication**: Conflicts are clearly marked with a purple indicator
4. **Resolution Options**:
   - **Keep Local**: Overwrite server with local changes
   - **Keep Server**: Accept server version and discard local changes

This approach was chosen because:
- It gives users control over their data
- It's transparent about conflicts
- It prevents accidental data loss
- It's simple to understand and use

## 📁 Project Structure

```
notes-pwa/
├── public/
│   ├── icons/           # PWA icons
│   ├── manifest.json    # Web App Manifest
│   └── sw.js           # Service Worker
├── src/
│   ├── app/
│   │   ├── globals.css  # Global styles
│   │   ├── layout.tsx   # Root layout
│   │   └── page.tsx     # Main page component
│   ├── components/
│   │   ├── EmptyState.tsx
│   │   ├── NoteCard.tsx
│   │   ├── NoteEditor.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SyncStatus.tsx
│   │   ├── Toast.tsx
│   │   └── UserIdModal.tsx
│   ├── hooks/
│   │   └── useNotes.ts  # Notes management hook
│   ├── lib/
│   │   ├── db.ts        # IndexedDB operations
│   │   ├── supabase.ts  # Supabase API client
│   │   └── sync.ts      # Sync manager
│   └── types/
│       └── index.ts     # TypeScript types
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## 🔧 Setup & Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd notes-pwa
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
```

## API Configuration

The application uses Supabase as the backend. The credentials are pre-configured:

- **Supabase URL**: `https://scwaxiuduzyziuyjfwda.supabase.co/rest/v1`
- **API Key**: Pre-configured in the application

**Note**: Each user must enter their email address as their User ID to isolate their data.

## 📱 Testing Offline Functionality

1. Open the application in Chrome/Edge
2. Open DevTools (F12)
3. Go to Network tab
4. Select "Offline" from the throttling dropdown
5. Test creating, editing, and deleting notes
6. Go back online and observe automatic sync

## 🎨 Design Decisions

### UI/UX
- **Warm, Paper-like Theme**: Chosen for a comfortable note-taking experience
- **Minimal Animations**: Subtle transitions for a polished feel
- **Mobile-First**: Responsive design with touch-friendly targets
- **Clear Sync Status**: Users always know the state of their data

### Technical
- **IndexedDB over localStorage**: Better for structured data and larger storage
- **Stale-While-Revalidate Caching**: Fast loads with background updates
- **Optimistic Updates**: UI updates immediately, syncs in background
- **UUID for IDs**: Server-generated to prevent conflicts

## Error Handling

The application handles various error scenarios:

- **Network Errors**: Operations are queued for retry
- **Validation Errors**: User-friendly error messages
- **Sync Failures**: Visual indicators with retry options
- **Conflict Detection**: Clear UI for resolution

## 📋 API Endpoints Used

| Operation | Method | Endpoint |
|-----------|--------|----------|
| Fetch All | GET | `/notes?user_id=eq.[USER_ID]&order=created_at.desc` |
| Fetch One | GET | `/notes?id=eq.[NOTE_ID]&user_id=eq.[USER_ID]` |
| Create | POST | `/notes` |
| Update | PATCH | `/notes?id=eq.[NOTE_ID]&user_id=eq.[USER_ID]` |
| Delete | DELETE | `/notes?id=eq.[NOTE_ID]&user_id=eq.[USER_ID]` |

## Future Improvements

- Push notifications when sync completes
- Note categories/tags
- Rich text editing
- Note sharing
- Export functionality
- Dark mode toggle

## 📄 License

MIT License

---