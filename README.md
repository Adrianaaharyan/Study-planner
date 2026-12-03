# StudyFlow: Student Study Planner & Productivity Dashboard

A full-stack MERN web app where students manage subjects, assignments, deadlines and daily study time, with a productivity dashboard, charts and a calendar.

**Stack:** React (Vite) · Node.js · Express · MongoDB (Mongoose) · JWT auth · Recharts
**Deployment:** Vercel (frontend) · Render (backend) · MongoDB Atlas (database)

---

## Features

| Requirement | Where it is |
|---|---|
| Student registration & login | `/register`, `/login`. Passwords hashed with bcrypt, JWT tokens |
| Add, edit, delete tasks | **Tasks** page: modal form, delete with confirm, tick to complete |
| Subject-wise study plans | **Study Plans** page: colour, weekly hour goal, exam date, plan notes, progress bars |
| Assignment deadlines | Every task has a type (task/assignment/exam/revision), priority and deadline; overdue tasks are highlighted |
| Track completed & pending | Tabs on the Tasks page (All / Pending / Completed / Overdue), plus search and filters |
| Daily & weekly productivity dashboard | **Dashboard**: today vs daily goal, streak, completion rate, overdue count |
| Progress charts | Daily study bar chart, 8-week trend line, task-status donut, time-by-subject bars |
| Calendar view | **Calendar**: month grid of deadlines and exam dates; click a day to see it or add a task there |
| Extra | Focus timer (stopwatch) that logs study sessions, profile & password change, dark mode, mobile layout |

## Project structure

```
study-planner/
├── server/                 # Express API
│   ├── config/db.js        # MongoDB connection
│   ├── models/             # User, Subject, Task, StudySession (Mongoose schemas)
│   ├── middleware/         # JWT auth guard, error handling
│   ├── routes/             # auth, subjects, tasks, sessions, dashboard
│   ├── app.js              # Express app (CORS, routes)
│   ├── server.js           # Entry point
│   └── seed.js             # Demo data
├── client/                 # React app (Vite)
│   ├── src/api/            # Axios instance with token interceptor
│   ├── src/context/        # AuthContext, ToastContext
│   ├── src/components/     # Layout, Modal, TaskForm, TaskItem, Icon…
│   ├── src/pages/          # Dashboard, Tasks, Subjects, Sessions, Calendar, Profile, Login, Register
│   └── vercel.json         # SPA routing for Vercel
└── render.yaml             # Render blueprint for the backend
```

## Database collections

- **users**: name, email (unique), password (hashed), dailyGoalMinutes
- **subjects**: user, name, color, weeklyGoalHours, examDate, notes
- **tasks**: user, subject, title, description, type, priority, status, dueDate, completedAt
- **studysessions**: user, subject, task, date, durationMinutes, notes

Every record is tied to a `user`, and every query filters by the logged-in user, so students only see their own data.

---

## Run it locally

**You need:** Node.js 18+ and either MongoDB installed locally or a free MongoDB Atlas cluster (see below).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env → set MONGO_URI and JWT_SECRET
npm run seed                # optional: creates demo@student.com / demo123 with sample data
npm run dev                 # API on http://localhost:5000
```

### 2. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173. Register a new account, or log in with **demo@student.com / demo123** if you ran the seed.
In development, Vite forwards `/api` requests to `localhost:5000`, so the client needs no `.env`.

---

## Deploy

### Step 1: MongoDB Atlas (database)
1. Create a free account at https://www.mongodb.com/cloud/atlas and create a **free M0 cluster**.
2. **Database Access** → add a database user with a username and password.
3. **Network Access** → add IP `0.0.0.0/0` so Render can connect.
4. **Connect → Drivers** → copy the connection string, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/study-planner?retryWrites=true&w=majority`
   (add the `/study-planner` database name before the `?`).

### Step 2: Render (backend)
1. Push this project to GitHub.
2. On https://render.com: **New → Web Service** → pick your repo.
3. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment variables:**
   - `MONGO_URI`: your Atlas string
   - `JWT_SECRET`: a long random string
   - `JWT_EXPIRES_IN`: `7d`
   - `CLIENT_URL`: your Vercel URL (add after step 3, e.g. `https://studyflow.vercel.app`)
5. Deploy, then open `https://<your-service>.onrender.com/api/health`. It should return `{"status":"ok"}`.

*(Or use **New → Blueprint**, which picks up the included `render.yaml`.)*

> Render's free tier sleeps after about 15 minutes idle, so the first request after that can take 30–50 seconds.

### Step 3: Vercel (frontend)
1. On https://vercel.com: **Add New → Project** → import the same repo.
2. **Root Directory:** `client`. The framework is auto-detected as **Vite**.
3. **Environment variable:** `VITE_API_URL` = `https://<your-service>.onrender.com` (no trailing slash, no `/api`).
4. Deploy.
5. Go back to Render and set `CLIENT_URL` to your Vercel URL, then redeploy so CORS allows it.

Optional: to seed demo data on Atlas, put the Atlas `MONGO_URI` in your local `server/.env` and run `npm run seed`.

---

## API reference

All routes except register/login need the header `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` → `{token, user}` |
| POST | `/api/auth/login` | `{email, password}` → `{token, user}` |
| GET / PUT | `/api/auth/me` | Get / update profile (`name`, `dailyGoalMinutes`, `password`) |
| GET / POST | `/api/subjects` | List (with task counts and weekly minutes) / create |
| GET / PUT / DELETE | `/api/subjects/:id` | Read / update / delete (tasks are kept but unlinked) |
| GET / POST | `/api/tasks` | List (filters: `status, subject, type, priority, from, to, search`) / create |
| GET / PUT / DELETE | `/api/tasks/:id` | Read / update / delete |
| GET / POST | `/api/sessions` | List (filters: `from, to, subject`) / log a study session |
| PUT / DELETE | `/api/sessions/:id` | Update / delete |
| GET | `/api/dashboard?tz=<offset>` | Summary stats, last 7 days, last 8 weeks, by-subject, upcoming, due today |

## Troubleshooting

- **"Cannot reach the server"**: the backend isn't running, or `VITE_API_URL` is wrong on Vercel.
- **CORS error in the browser console**: `CLIENT_URL` on Render must exactly match your Vercel URL (https, no trailing slash).
- **`MongoServerError: bad auth`**: wrong Atlas username or password in `MONGO_URI`. URL-encode special characters in the password.
- **Refreshing a page on Vercel gives 404**: make sure `client/vercel.json` is deployed (it is included).
