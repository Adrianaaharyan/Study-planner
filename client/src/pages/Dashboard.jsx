import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { formatMinutes } from '../utils/date.js';

const weekday = (k) => new Date(`${k}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
const shortDate = (k) => new Date(`${k}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function GoalRing({ value, goal }) {
  const pct = goal ? Math.min(value / goal, 1) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" className="ring">
      <circle cx="42" cy="42" r={r} className="ring-track" />
      <circle cx="42" cy="42" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      <text x="42" y="47" textAnchor="middle">{Math.round(pct * 100)}%</text>
    </svg>
  );
}

const tooltipStyle = {
  contentStyle: { borderRadius: 10, border: '1px solid var(--line)', background: 'var(--surface)', fontSize: 13 },
  labelStyle: { color: 'var(--ink)', fontWeight: 600 },
};

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get('/dashboard', { params: { tz: new Date().getTimezoneOffset() } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const toggle = async (task) => {
    try {
      await api.put(`/tasks/${task._id}`, { status: task.status === 'completed' ? 'pending' : 'completed' });
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  if (error) return <div className="alert">{error}</div>;
  if (!data) return <div className="page-center"><div className="spinner" /></div>;

  const { summary, last7Days, last8Weeks, bySubject, upcoming, todayTasks } = data;
  const dailyChart = last7Days.map((d) => ({ ...d, label: weekday(d.date), hours: +(d.minutes / 60).toFixed(1) }));
  const weeklyChart = last8Weeks.map((w) => ({ ...w, label: shortDate(w.weekStart), hours: +(w.minutes / 60).toFixed(1) }));
  const statusChart = [
    { name: 'Completed', value: summary.completed, color: 'var(--good)' },
    { name: 'In progress', value: summary.inProgress, color: 'var(--accent)' },
    { name: 'Pending', value: summary.pending, color: 'var(--warn)' },
  ].filter((s) => s.value > 0);
  const isEmpty = summary.totalTasks === 0 && summary.weekMinutes === 0;

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="muted">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="head-actions">
          <Link to="/sessions" className="btn btn-ghost"><Icon name="clock" /> Log study time</Link>
          <Link to="/tasks?new=1" className="btn btn-primary"><Icon name="plus" /> New task</Link>
        </div>
      </div>

      {isEmpty && (
        <div className="card onboarding">
          <h3>Let's get you set up</h3>
          <ol>
            <li><Link to="/subjects">Add your subjects</Link> and set a weekly study goal for each.</li>
            <li><Link to="/tasks?new=1">Add tasks and assignments</Link> with deadlines.</li>
            <li><Link to="/sessions">Log study sessions</Link> (or use the focus timer) — your charts fill in automatically.</li>
          </ol>
        </div>
      )}

      <div className="stats">
        <div className="card stat stat-goal">
          <GoalRing value={summary.todayMinutes} goal={summary.dailyGoalMinutes} />
          <div>
            <small>Studied today</small>
            <strong>{formatMinutes(summary.todayMinutes)}</strong>
            <span className="muted">of {formatMinutes(summary.dailyGoalMinutes)} goal</span>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon i-good"><Icon name="check" /></div>
          <small>Tasks completed</small>
          <strong>{summary.completed}<span className="of">/{summary.totalTasks}</span></strong>
          <div className="bar"><i style={{ width: `${summary.completionRate}%` }} /></div>
        </div>
        <div className="card stat">
          <div className="stat-icon i-warn"><Icon name="tasks" /></div>
          <small>Pending</small>
          <strong>{summary.pending + summary.inProgress}</strong>
          <span className="muted">{summary.inProgress} in progress</span>
        </div>
        <div className="card stat">
          <div className="stat-icon i-bad"><Icon name="alert" /></div>
          <small>Overdue</small>
          <strong className={summary.overdue ? 'text-bad' : ''}>{summary.overdue}</strong>
          <span className="muted">{summary.overdue ? 'Needs attention' : 'All on track'}</span>
        </div>
        <div className="card stat">
          <div className="stat-icon i-accent"><Icon name="flame" /></div>
          <small>Study streak</small>
          <strong>{summary.streak} <span className="of">day{summary.streak === 1 ? '' : 's'}</span></strong>
          <span className="muted">{formatMinutes(summary.weekMinutes)} this week</span>
        </div>
      </div>

      <div className="grid-dash">
        <div className="card">
          <div className="card-head">
            <h3>Daily study time</h3>
            <span className="muted">Last 7 days</span>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} unit="h" allowDecimals={false} />
                <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--hover)' }}
                  formatter={(v, n, p) => [formatMinutes(p.payload.minutes), 'Studied']} />
                <Bar dataKey="hours" fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Task status</h3>
            <span className="muted">{summary.completionRate}% done</span>
          </div>
          {statusChart.length ? (
            <div className="donut-wrap">
              <div className="chart chart-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusChart} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
                      {statusChart.map((s) => <Cell key={s.name} fill={s.color} />)}
                    </Pie>
                    <Tooltip {...tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="legend">
                {statusChart.map((s) => (
                  <li key={s.name}><i style={{ background: s.color }} />{s.name}<b>{s.value}</b></li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="empty">No tasks yet.</p>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Weekly progress</h3>
            <span className="muted">Last 8 weeks</span>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyChart} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <YAxis yAxisId="h" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} unit="h" allowDecimals={false} />
                <YAxis yAxisId="t" hide />
                <Tooltip {...tooltipStyle}
                  formatter={(v, n, p) => (n === 'hours' ? [formatMinutes(p.payload.minutes), 'Studied'] : [v, 'Tasks done'])} />
                <Line yAxisId="h" type="monotone" dataKey="hours" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="t" type="monotone" dataKey="completed" stroke="var(--good)" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="legend inline">
            <li><i style={{ background: 'var(--accent)' }} />Study hours</li>
            <li><i style={{ background: 'var(--good)' }} />Tasks completed</li>
          </ul>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Time by subject</h3>
            <span className="muted">Last 30 days</span>
          </div>
          {bySubject.length ? (
            <ul className="subject-bars">
              {bySubject.map((s) => (
                <li key={s.subjectId || 'none'}>
                  <div className="row-between">
                    <span><i className="dot" style={{ background: s.color }} />{s.name}</span>
                    <b>{formatMinutes(s.minutes)}</b>
                  </div>
                  <div className="bar"><i style={{ width: `${(s.minutes / bySubject[0].minutes) * 100}%`, background: s.color }} /></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Log a study session to see this.</p>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Due today</h3>
            <Link to="/tasks" className="link">All tasks</Link>
          </div>
          {todayTasks.length ? (
            <div className="task-list">
              {todayTasks.map((t) => <TaskItem key={t._id} task={t} onToggle={toggle} compact />)}
            </div>
          ) : (
            <p className="empty">Nothing due today 🎉</p>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Upcoming deadlines</h3>
            <Link to="/calendar" className="link">Calendar</Link>
          </div>
          {upcoming.length ? (
            <div className="task-list">
              {upcoming.map((t) => <TaskItem key={t._id} task={t} onToggle={toggle} compact />)}
            </div>
          ) : (
            <p className="empty">No upcoming deadlines.</p>
          )}
        </div>
      </div>
    </div>
  );
}
