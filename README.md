# StudyFlow: Student Study Planner & Productivity Dashboard

A full-stack MERN web application where students manage subjects, assignments, deadlines and daily study time, with a productivity dashboard, progress charts and a calendar.

**Capstone Project**

| | |
|---|---|
| **Submitted by** | Adriana Aharyan |
| **Roll No** | 2501730153 |
| **Submitted to** | Prateek Raj |

## 🔗 Live demo

| | |
|---|---|
| **Application** | https://study-planner-red-seven.vercel.app |
| **Backend API** | https://study-planner-api-u7hd.onrender.com/api/health |
| **Demo login** | `demo@student.com` / `demo123` (or click **Use demo account** on the login page) |

> ⏳ The backend runs on a free Render plan and sleeps when idle. The **first load can take up to 50 seconds**; after that it is fast.

---

## Features

| Requirement | Where to find it |
|---|---|
| Student registration and login | `/register` and `/login`. Passwords are hashed with bcrypt and sessions use JWT tokens |
| Add, edit and delete tasks | **Tasks** page: modal form, tick to complete, delete with confirmation |
| Subject-wise study plans | **Study Plans** page: colour, weekly hour goal, exam date with countdown, plan notes, progress bars |
| Assignment deadlines | Every task has a type (task, assignment, exam, revision), priority and deadline; overdue tasks are highlighted |
| Completed and pending tracking | Tabs for All, Pending, Completed and Overdue, plus search and filters |
| Daily and weekly productivity dashboard | **Dashboard**: today vs daily goal, completion rate, overdue count, study streak |
| Progress charts | Daily study bar chart, 8-week trend line, task status donut, time by subject |
| Calendar view | **Calendar**: month grid of deadlines and exam dates; click a day to view or add tasks |
| Extras | Focus timer that logs study sessions, profile and password change, dark mode, mobile layout |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Recharts, CSS |
| Backend | Node.js, Express.js, Mongoose, JSON Web Tokens, bcryptjs |
| Database | MongoDB Atlas |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Architecture

```
React app (Vercel)  ──HTTPS + JSON──▶  Express API (Render)  ──Mongoose──▶  MongoDB Atlas
   login token in the browser           checks the token on every route       users, subjects,
   sent with every request              filters data by logged-in user         tasks, studysessions
```

## Project structure

```
study-planner/
├── server/                 # Express API
│   ├── config/db.js        # MongoDB connection
│   ├── models/             # User, Subject, Task, StudySession
│   ├── middleware/         # JWT auth guard, error handling
│   ├── routes/             # auth, subjects, tasks, sessions, dashboard
│   ├── app.js              # Express app (CORS, routes)
│   ├── server.js           # Entry point
│   └── seed.js             # Demo data script
├── client/                 # React app (Vite)
│   ├── src/api/            # Axios instance with token interceptor
│   ├── src/context/        # Auth and toast context
│   ├── src/components/     # Layout, Modal, TaskForm, TaskItem, Icon
│   ├── src/pages/          # Dashboard, Tasks, Subjects, Sessions, Calendar, Profile, Login, Register
│   └── vercel.json         # Single-page-app routing for Vercel
└── render.yaml             # Render blueprint for the backend
```

## Database collections

| Collection | Main fields |
|---|---|
| **users** | name, email (unique), password (hashed), dailyGoalMinutes |
| **subjects** | user, name, color, weeklyGoalHours, examDate, notes |
| **tasks** | user, subject, title, description, type, priority, status, dueDate, completedAt |
| **studysessions** | user, subject, task, date, durationMinutes, notes |

Every record belongs to a `user`, and every query filters by the logged-in user, so students only ever see their own data.

---

## Run it locally

**Requirements:** Node.js 18 or newer, and a MongoDB database (a free MongoDB Atlas cluster works).

### 1. Get the code

```bash
git clone https://github.com/Adrianaaharyan/Study-planner.git
cd Study-planner
```

### 2. Backend

```bash
cd server
npm install
```

Create a file named `.env` inside `server` (copy `.env.example`) and fill it in:

| Variable | Value |
|---|---|
| `PORT` | `5000` |
| `MONGO_URI` | Your Atlas connection string, with the database name added: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/study-planner` |
| `JWT_SECRET` | Any long random string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | `http://localhost:5173` |

Then start the API:

```bash
npm run seed     # optional: creates demo@student.com / demo123 with sample data
npm run dev      # API on http://localhost:5000
```

### 3. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev      # app on http://localhost:5173
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to `localhost:5000`, so the client needs no `.env` file.

---

## Deploy

1. **MongoDB Atlas:** create a free M0 cluster, add a database user, allow network access from `0.0.0.0/0`, and copy the connection string (add `/study-planner` before any `?`).
2. **Render (backend):** New → Web Service from this repository.
   - Root Directory: `server`, Build Command: `npm install`, Start Command: `npm start`, Instance: Free
   - Environment variables: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`
3. **Vercel (frontend):** Add New → Project from this repository.
   - Root Directory: `client`, Framework: Vite
   - Environment variable: `VITE_API_URL` = your Render URL (no trailing slash, no `/api`)
4. Set `CLIENT_URL` on Render to your exact Vercel URL (https, no trailing slash) and let Render redeploy.

Both hosts redeploy automatically on every `git push`.

---

## API reference

All routes except register, login and health need the header `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` returns `{token, user}` |
| POST | `/api/auth/login` | `{email, password}` returns `{token, user}` |
| GET, PUT | `/api/auth/me` | Read or update the profile (`name`, `dailyGoalMinutes`, `password`) |
| GET, POST | `/api/subjects` | List (with task counts and weekly minutes) or create |
| GET, PUT, DELETE | `/api/subjects/:id` | Read, update or delete (tasks are kept but unlinked) |
| GET, POST | `/api/tasks` | List (filters: `status, subject, type, priority, from, to, search`) or create |
| GET, PUT, DELETE | `/api/tasks/:id` | Read, update or delete |
| GET, POST | `/api/sessions` | List (filters: `from, to, subject`) or log a study session |
| PUT, DELETE | `/api/sessions/:id` | Update or delete |
| GET | `/api/dashboard?tz=<offset>` | Summary stats, last 7 days, last 8 weeks, by subject, upcoming, due today |
| GET | `/api/health` | Service check |

## Troubleshooting

| Problem | Fix |
|---|---|
| `bad auth: authentication failed` | Wrong username or password in `MONGO_URI`. Remove the `< >` brackets and avoid special characters in the password |
| `querySrv ECONNREFUSED` | Your network blocks the DNS lookup. The project already sets public DNS in `server/config/db.js`; if it still fails, try a mobile hotspot |
| `Could not connect... IP that isn't whitelisted` | Add `0.0.0.0/0` under Atlas Network Access and wait until it shows Active |
| Login says "Cannot reach the server" | The backend is not running, is still waking up, or `VITE_API_URL` is wrong. Redeploy Vercel after changing it |
| CORS error in the browser console | `CLIENT_URL` on Render must exactly match the address in the browser bar |
| Charts look empty | The demo data is dated from the day it was seeded. Run `npm run seed` again, or log some study time |

---

## Future scope

Email reminders for deadlines, a Pomodoro mode with breaks, recurring tasks, export to PDF or CSV, Google Calendar sync, and automated tests.

Built by **Adriana Aharyan** (Roll No 2501730153) as a capstone project, submitted to **Prateek Raj**.
