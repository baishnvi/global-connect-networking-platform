# 🌐 Global Connect Networking Platform

A MERN networking platform where users connect with professionals, share skills, post updates, message each other, and discover jobs.

## 🚀 Live Demo

| | |
|---|---|
| **Live URL** | https://alternative-specially-euro-about.trycloudflare.com |
| **Demo Gmail** | `demo@gmail.com` |
| **Demo Password** | `Demo@1234` |

> ℹ️ The live link is served through a Cloudflare quick tunnel from the local production build (`NODE_ENV=production` serving `frontend/dist` + API). It may go offline if the tunnel/host machine restarts; on a permanent host (Render), the same single service serves the app and API.

## 📸 Live Screenshots

### Landing page
![Landing page](docs/screenshots/landing.png)

### Feed (logged in as demo user)
![Feed](docs/screenshots/feed.png)

### Profile (demo user)
![Profile](docs/screenshots/profile.png)

## Architecture

| Layer | Tech | Location |
|-------|------|----------|
| Frontend | React 19 + Vite + Tailwind CSS v4 | `frontend/` |
| Backend | Node.js + Express 5 + Socket.IO | `server.js`, `routes/`, `controllers/` |
| Database | MongoDB + Mongoose | `models/`, `config/db.js` |
| Media | Cloudinary (optional) or local `uploads/` | `config/cloudinary.js` |

In production the Express server also serves the built React app from `frontend/dist`, so the whole app runs from **one Render web service** (same-origin, no CORS issues).

## Features

- 🔐 JWT authentication (register, login, logout, session restore via `/api/auth/me`)
- 👤 Editable profiles with bio, location, company, skills, education and experience
- 🔍 People search with name / skill / location filters
- 🤝 Connect (request → accept / decline / remove) system
- 📌 Bookmark / save profiles
- 📝 Feed with posts, image uploads, likes and comments
- 💬 Direct messages
- 💼 Jobs board with search, apply, save and post a job
- 📱 Responsive layout for desktop, tablet and mobile

## Quick start (local)

Requirements: Node.js 20+, MongoDB (local or Atlas).

```bash
# 1. Backend
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000 (nodemon)

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```

### Single-server production-style run locally

```bash
npm run build               # installs frontend deps and builds frontend/dist
npm start                   # http://localhost:5000 serves API + app
```

### Run tests

With MongoDB and the server running (`JWT_SECRET` set):

```bash
# API integration tests (creates uniquely-named test users; never resets data)
BASE_URL=http://localhost:5000 JWT_SECRET=<same secret> MONGO_URI=<same uri> npm test

# Real-browser E2E tests (headless Chrome/Edge via DevTools protocol)
BASE_URL=http://localhost:5000 JWT_SECRET=<same secret> npm run test:e2e
```

## Environment variables

See [`.env.example`](./.env.example). Required in production:

| Variable | Required | Purpose |
|----------|----------|---------|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random secret used to sign JWTs |
| `CLIENT_URLS` | optional | Comma-separated allowed frontend origins (for separately hosted frontends) |
| `PORT` | optional | Set automatically by Render |
| `NODE_ENV` | recommended | `production` on Render |
| `CLOUDINARY_*` | optional | Persistent image uploads |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | optional | Admin API login |

Frontend variable (only for a separately hosted frontend such as Vercel):

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Backend origin, e.g. `https://your-service.onrender.com`. Leave empty when the backend serves the frontend. |

## Deployment

### Render (recommended: one service serves API + frontend)

1. Create a **Web Service** pointing at this repository.
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Health check path: `/api/health`
5. Environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and optionally `CLOUDINARY_*`, `CLIENT_URLS`.

`render.yaml` describes the same setup as a blueprint.

### Vercel (separate frontend)

- Root directory: `frontend`
- Build command: `npm run build`, output directory: `dist` (see `frontend/vercel.json`)
- Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com`
- On Render, add the Vercel domain to `CLIENT_URLS` (or set `ALLOW_VERCEL_PREVIEWS=true`).

## Project structure

```
config/        DB, CORS, Cloudinary, Socket.IO setup
controllers/   Route handlers (auth, users, posts, jobs, messages, search, admin)
middleware/    JWT auth, admin auth, uploads, rate limiting
models/        Mongoose schemas (User, Post, Job, Message)
routes/        Express routers mounted under /api/*
frontend/      React + Vite SPA
tests/         End-to-end API tests (node tests/api.test.js)
uploads/       Local image storage when Cloudinary is not configured
```
