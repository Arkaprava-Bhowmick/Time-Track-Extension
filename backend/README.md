# Backend (Node.js + SQLite)

Install and run:

```bash
cd backend
npm install
npm start
```

By default server listens on port 3000. The database is at `backend/data/timetrack.db`.

Endpoints:
- POST /api/track  {clientId, entries:[{domain, duration}]}
- POST /api/classify {domain, productive}
- GET /api/report?days=7
- GET /dashboard (UI)
