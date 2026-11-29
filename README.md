# Wayfarer – Travel Planner (React + Express + MongoDB)

Interactive trip planner: Google Maps pins, chronological itinerary, destination cards with notes, document storage,
a server-calculated **Budget vs. Actual** meter, plus two chatbot features (trip-aware assistant, AI itinerary generator).

## Run
```bash
# 1. MongoDB running locally (or set MONGODB_URI to Atlas)
cd server && cp .env.example .env && npm i && npm run dev     # http://localhost:5000
cd client && cp .env.example .env && npm i && npm run dev     # http://localhost:5173
```
Keys: `GOOGLE_MAPS_API_KEY` (server, Places API New), `VITE_GOOGLE_MAPS_KEY` (browser, Maps JavaScript API), `ANTHROPIC_API_KEY` (optional, AI features).

## Architecture
- `server/src/models` Mongoose schema: one flexible Trip document with nested `destinations[]`, `days[].activities[]`, `documents[]`.
- `server/src/services/trip.js` validation + **all budget maths** (`budgetSummary`) + chronological sorting.
- `server/src/routes` REST: trips, places (Google Places proxy), assistant (chat + generate), file upload via multer.
- `client/src/components` presentation only; every mutation returns the full trip + budget summary from the server.

## API
`GET/POST /api/trips` · `GET/PATCH/DELETE /api/trips/:id` · `POST/PATCH/DELETE /api/trips/:id/destinations[/:destId]`
`POST/PATCH/DELETE /api/trips/:id/days/:dayId/activities[/:actId]` · `POST/DELETE /api/trips/:id/documents[/:docId]`
`GET /api/places/search?q=` · `POST /api/assistant/chat` · `POST /api/assistant/generate`
