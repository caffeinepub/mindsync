# MindSync

## Current State
New project. Empty Motoko backend (stub actor). No frontend yet.

## Requested Changes (Diff)

### Add
- Motoko backend: session management with 4-digit codes, store/retrieve typed text per session, clear session
- Spectator page (`/`): minimal dark search-like UI, auto-syncing text input (no submit), fake loading animation after typing stops
- Performer page (`/view`): session code entry, real-time display of received text, reveal mode toggle (instant vs slow letter-by-letter), delay setting (0-3s), partial reveal mode, panic button to hide screen, clear/reset button
- Session system: 4-digit numeric code, performer enters code to connect to spectator's session
- Polling every 500ms from performer side to fetch latest text
- PWA manifest + service worker for installability

### Modify
- Backend actor: replace stub with session-aware text store

### Remove
- Nothing

## Implementation Plan
1. Backend: `createSession(code)`, `updateText(code, text)`, `getText(code)`, `clearSession(code)` functions in Motoko
2. Frontend routing: `/` = spectator, `/view` = performer (using hash routing)
3. Spectator page: dark minimal UI with centered input, 500ms debounce calling `updateText`, subtle pulsing dot (hidden, just UX feel)
4. Performer page: code entry form → connected view with live polling, reveal controls, panic overlay
5. PWA: manifest.json, service worker
