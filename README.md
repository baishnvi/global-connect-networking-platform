# 🌐 Global Connect Networking Platform

A modern MERN networking platform where users connect with professionals, share skills, post updates, message each other, and discover jobs — built with a responsive UI and production-ready deployment.

---

## 🚀 Live Demo

🔗 **Live Link:** https://global-connect-networking-platform-doty.onrender.com

### 🔑 Demo Credentials

| | |
|---|---|
| **Demo Gmail** | `demo@gmail.com` |
| **Demo Password** | `Demo@1234` |

---

## 📸 Project Screenshots

### Live Home Page
![Global Connect live home page](docs/screenshots/live-home.png)

### Landing Page
![Landing page](docs/screenshots/landing.png)

### Feed (logged in as demo user)
![Feed](docs/screenshots/feed.png)

### Profile (demo user)
![Profile](docs/screenshots/profile.png)

---

## ✨ Features

- 👤 **User Authentication** — Sign up, login, logout and session restore with JWT
- 🔍 **Search & Filters** — Find people by name, skills or location
- ❤️ **Connect / Follow System** — Send, accept, decline or remove connections
- 📌 **Bookmark / Save Profiles** — Save profiles to revisit later
- 🧑‍💻 **Public Profile Pages** — Editable bio, location, company, skills, education and experience
- 📝 **Feed & Posts** — Create posts with image uploads, likes and comments
- 💬 **Direct Messages** — Real-time 1-to-1 chat with Socket.IO
- 💼 **Jobs Board** — Search, filter, apply, save and post jobs
- 📱 **Responsive Design** — Works smoothly on desktop, tablet and mobile

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, Axios |
| **Backend** | Node.js, Express 5, Socket.IO |
| **Database** | MongoDB, Mongoose |
| **Auth** | JWT, bcryptjs |
| **Media** | Cloudinary (optional) or local `uploads/` |
| **Deployment** | Render (single web service for API + frontend) |

In production the Express server also serves the built React app from `frontend/dist`, so the whole app runs from **one Render web service** (same-origin, no CORS issues).

---

## 🏗️ Architecture

| Layer | Tech | Location |
|---|---|---|
| Frontend | React 19 + Vite + Tailwind CSS v4 | `frontend/` |
| Backend | Node.js + Express 5 + Socket.IO | `server.js`, `routes/`, `controllers/` |
| Database | MongoDB + Mongoose | `models/`, `config/db.js` |
| Media | Cloudinary or local uploads | `config/cloudinary.js`, `uploads/` |

---

## 🚀 Quick Start (Local)

**Requirements:** Node.js 20+, MongoDB (local or Atlas).

```bash
# 1. Backend
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000 (nodemon)

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

### Single-server production-style run locally

```bash
npm run build               # installs frontend deps and builds frontend/dist
npm start                   # http://localhost:5000 serves API + app
```

### Run Tests

With MongoDB and the server running (`JWT_SECRET` set):

```bash
# API integration tests (creates uniquely-named test users; never resets data)
BASE_URL=http://localhost:5000 JWT_SECRET=<same secret> MONGO_URI=<same uri> npm test

# Real-browser E2E tests (headless Chrome/Edge via DevTools protocol)
BASE_URL=http://localhost:5000 JWT_SECRET=<same secret> npm run test:e2e
```

---

## ⚙️ Environment Variables

See [`.env.example`](./.env.example). Required in production:

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random secret used to sign JWTs |
| `CLIENT_URLS` | optional | Comma-separated allowed frontend origins |
| `PORT` | optional | Set automatically by Render |
| `NODE_ENV` | recommended | `production` on Render |
| `CLOUDINARY_*` | optional | Persistent image uploads |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | optional | Admin API login |

Frontend variable (only for a separately hosted frontend):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend origin, e.g. `https://your-service.onrender.com`. Leave empty when the backend serves the frontend. |

---

## ☁️ Deployment

### Render (recommended: one service serves API + frontend)

1. Create a **Web Service** pointing at this repository (`main` branch).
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

---

## 📁 Project Structure

```
config/        DB, CORS, Cloudinary, Socket.IO setup
controllers/   Route handlers (auth, users, posts, jobs, messages, search, admin)
middleware/    JWT auth, admin auth, uploads, rate limiting
models/        Mongoose schemas (User, Post, Job, Message)
routes/        Express routers mounted under /api/*
frontend/      React + Vite SPA
tests/         API + browser E2E tests
docs/          README screenshots
uploads/       Local image storage when Cloudinary is not configured
```
