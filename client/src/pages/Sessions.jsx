import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import { dayKey, formatMinutes, toDateTimeInput } from '../utils/date.js';

const fmtClock = (s) =>
  `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function FocusTimer({ subjects, onSave }) {
  const [subject, setSubject] = useState('');
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(null);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return undefined;
    startRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(baseRef.current + Math.floor((Date.now() - startRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    if (running) baseRef.current = elapsed;
    setRunning(!running);
  };
  const reset = () => {
    setRunning(false);
    baseRef.current = 0;
    setElapsed(0);
  };
  const finish = async () => {
    const minutes = Math.max(1, Math.round(elapsed / 60));
    setRunning(false);
    const ok = await onSave({
      subject: subject || null,
      durationMinutes: minutes,
      date: new Date().toISOString(),
      notes: 'Focus timer session',
    });
    if (ok) reset();
  };

  return (
    <div className="card timer-card">
      <div className="card-head">
        <h3>Focus timer</h3>
        <span className={`pulse ${running ? 'on' : ''}`}>{running ? 'Studying' : 'Paused'}</span>
      </div>
      <div className="clock">{fmtClock(elapsed)}</div>
      <select value={subject} onChange={(e) => setSubject(e.target.value)} disabled={running}>
        <option value="">General (no subject)</option>
        {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
      </select>
      <div className="timer-actions">
        <button className="btn btn-primary" onClick={toggle}>
          <Icon name={running ? 'pause' : 'play'} size={16} /> {running ? 'Pause' : elapsed ? 'Resume' : 'Start'}
        </button>
        <button className="btn btn-ghost" onClick={reset} disabled={!elapsed}><Icon name="reset" size={16} /> Reset</button>
        <button className="btn btn-good" onClick={finish} disabled={elapsed < 30}><Icon name="check" size={16} /> Save</button>
      </div>
      <small className="muted">Sessions under 30 seconds can't be saved. Saved time counts toward your goals.</small>
    </div>
  );
}

function ManualForm({ subjects, onSave }) {
  const [form, setForm] = useState({ subject: '', durationMinutes: 60, date: toDateTimeInput(new Date()), notes: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const ok = await onSave({
      subject: form.subject || null,
      durationMinutes: Number(form.durationMinutes),
      date: new Date(form.date).toISOString(),
      notes: form.notes,
    });
    if (ok) setForm({ ...form, notes: '' });
  };
  return (
    <form className="card form" onSubmit={submit}>
      <div className="card-head"><h3>Log a session</h3></div>
      <label className="field">
        <span>Subject</span>
        <select value={form.subject} onChange={set('subject')}>
          <option value="">General (no subject)</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Duration (minutes)</span>
          <input type="number" min="1" max="1440" required value={form.durationMinutes} onChange={set('durationMinutes')} />
        </label>
        <label className="field">
          <span>When</span>
          <input type="datetime-local" required value={form.date} onChange={set('date')} />
        </label>
      </div>
      <label className="field">
        <span>Notes</span>
        <input maxLength={500} value={form.notes} onChange={set('notes')} placeholder="What did you cover?" />
      </label>
      <button className="btn btn-primary"><Icon name="plus" size={16} /> Add session</button>
    </form>
  );
}

export default function Sessions() {
  const toast = useToast();
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const from = new Date(Date.now() - 30 * 86400000).toISOString();
      const [se, su] = await Promise.all([api.get('/sessions', { params: { from } }), api.get('/subjects')]);
      setSessions(se.data);
      setSubjects(su.data);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (data) => {
    try {
      await api.post('/sessions', data);
      toast(`Logged ${formatMinutes(data.durationMinutes)} of study`);
      load();
      return true;
    } catch (e) {
      toast(errorMessage(e), 'error');
      return false;
    }
  };

  const remove = async (s) => {
    if (!window.confirm('Delete this session?')) return;
    try {
      await api.delete(`/sessions/${s._id}`);
      setSessions((xs) => xs.filter((x) => x._id !== s._id));
      toast('Session deleted');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const grouped = useMemo(() => {
    const map = new Map();
    sessions.forEach((s) => {
      const k = dayKey(s.date);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(s);
    });
    return [...map.entries()];
  }, [sessions]);

  const total = sessions.reduce((a, s) => a + s.durationMinutes, 0);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Study Sessions</h1>
          <p className="muted">Track your study time with the focus timer or log it manually.</p>
        </div>
      </div>

      <div className="grid-sessions">
        <FocusTimer subjects={subjects} onSave={save} />
        <ManualForm subjects={subjects} onSave={save} />
      </div>

      <div className="card">
        <div className="card-head">
          <h3>History</h3>
          <span className="muted">Last 30 days · {formatMinutes(total)} total</span>
        </div>
        {loading ? (
          <div className="page-center"><div className="spinner" /></div>
        ) : grouped.length === 0 ? (
          <p className="empty">No sessions logged yet. Start the timer above!</p>
        ) : (
          <div className="history">
            {grouped.map(([day, list]) => (
              <div key={day} className="history-day">
                <div className="row-between history-date">
                  <b>{new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</b>
                  <span className="muted">{formatMinutes(list.reduce((a, s) => a + s.durationMinutes, 0))}</span>
                </div>
                {list.map((s) => (
                  <div key={s._id} className="session-row">
                    <i className="dot" style={{ background: s.subject?.color || '#94a3b8' }} />
                    <div className="grow">
                      <div>{s.subject?.name || 'General'}</div>
                      {s.notes && <small className="muted">{s.notes}</small>}
                    </div>
                    <small className="muted">{new Date(s.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</small>
                    <b className="duration">{formatMinutes(s.durationMinutes)}</b>
                    <button className="icon-btn danger" onClick={() => remove(s)} title="Delete"><Icon name="trash" size={15} /></button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
