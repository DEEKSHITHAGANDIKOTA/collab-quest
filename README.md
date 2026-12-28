# Collab Quest — Peer-to-Peer Skill Exchange & Mentorship Platform

A full-stack **MERN + TypeScript + Socket.IO** platform where peers exchange 1-on-1 skills using an atomic Skill-Credit wallet, real-time chat with code snippets, conflict-free session booking, durable 24h/15m reminders, live shared session notes, and gamified learning quests.

## Key Engineering Highlights
- **Bidirectional Weighted Skill Matching:** Ranks peers where your `skillsWanted` overlap their `skillsOffered` AND vice versa, boosted by ratings and XP.
- **Atomic Skill-Credit Wallet & Conflict Locking:** Uses MongoDB conditional `$inc` (`credits >= 1`) to prevent negative balances under concurrent bookings and checks mentor/learner time-slot overlap.
- **Real-Time Chat & Collaborative Notes (`Socket.IO`):** Room-based chat with online/offline presence, typing indicators, code blocks, read receipts, and live shared session notepads.
- **Durable Session Reminders & `.ics` Export:** Persistent `ReminderJob` scheduler (`24H_BEFORE`, `15M_BEFORE`) + RFC 5545 `.ics` calendar file downloads.
- **Zero-Friction Local Run:** Automatically starts an in-memory MongoDB (`mongodb-memory-server`) and seeds 24 community peers when `MONGODB_URI` is empty—and connects seamlessly to **MongoDB Atlas** when `MONGODB_URI` is set.

## Quick Start

### 1. Backend
```bash
cd backend
npm install
npm run dev
```
- API: `http://localhost:5001`
- Swagger Docs: `http://localhost:5001/api-docs`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5174`

### Demo Accounts (Auto-Seeded)
- `alex@collabquest.dev` / `Demo@1234` (Deekshitha G — Spring Boot & React)
- `aarav@collabquest.dev` / `Demo@1234` (Aarav Sharma — System Design & Docker)

### 3. Tests
```bash
cd backend
npm test
```

## Cloud Deployment (Render + MongoDB Atlas + Vercel)
1. Create a free MongoDB Atlas cluster and copy `MONGODB_URI`.
2. Deploy `backend` on Render using `render.yaml` (`MONGODB_URI` + `CLIENT_ORIGIN`).
3. Deploy `frontend` on Vercel (`VITE_API_URL=https://<your-render-api>.onrender.com`).
