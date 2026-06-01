# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Run both frontend and backend concurrently (from root)
npm run dev

# Backend only (port 3000)
npm run backend

# Frontend only (port 5173)
npm run frontend

# Run all backend tests
cd backend && npm run test

# Run a single test file
cd backend && node --experimental-vm-modules node_modules/jest/bin/jest.js tests/todos.test.js --runInBand --forceExit
```

## Architecture

This is a full-stack todo app: **Vue 3 frontend** (Vite, port 5173) + **Express backend** (port 3000) backed by **Firebase Realtime Database** via the Admin SDK.

### Backend (`backend/`)

- `src/app.js` — Express entry point; only starts the HTTP server when executed directly (not imported), enabling supertest integration tests
- `src/config/firebase.js` — Firebase Admin SDK initialization; guards against double-init; requires `FIREBASE_DATABASE_URL` env var and `serviceAccountKey.json` (gitignored)
- `src/routes/todos.js` — All CRUD routes mounted at `/api/todos`

CRUD endpoints: `GET /api/todos`, `POST /api/todos`, `PATCH /api/todos/:id`, `DELETE /api/todos/:id`.

**Firebase data model** — Realtime DB at `/todos/{autoId}`:
```json
{ "title": "string", "completed": false, "dueDate": "YYYY-MM-DD | null", "createdAt": 1234567890 }
```

**Testing** — Jest with supertest; Firebase Admin SDK fully mocked via `jest.unstable_mockModule()` (ESM). Tests require the experimental VM modules flag already baked into the `test` script.

### Frontend (`frontend/`)

- `src/App.vue` — All reactive state lives here (`ref`, `computed`); API calls dispatched from here
- `src/components/TodoForm.vue` / `TodoItem.vue` — presentational components; communicate up via `emit`
- `src/api/todos.js` — Axios instance with `baseURL: http://localhost:3000/api`; single source for all API calls

State pattern: `App.vue` owns state → passes props down → receives emits → calls API → updates local array. No Pinia/Vuex.

### ESM

Both backend and frontend use `"type": "module"`. All imports must use ESM syntax.

## Environment Setup

Backend requires `backend/.env`:
```
FIREBASE_DATABASE_URL=https://<project-id>-default-rtdb.firebaseio.com
PORT=3000
```

And `backend/serviceAccountKey.json` (Firebase service account credentials — never commit).
