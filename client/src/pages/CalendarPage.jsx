import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { dayKey } from '../utils/date.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const toast = useToast();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selected, setSelected] = useState(dayKey(new Date()));
  const [editing, setEditing] = useState(null);

  // Grid: 6 weeks starting on the Monday on/before the 1st
  const days = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursor]);

  const load = useCallback(async () => {
    try {
      const from = days[0].toISOString();
      const to = new Date(days[41].getFullYear(), days[41].getMonth(), days[41].getDate(), 23, 59, 59).toISOString();
      const [t, s] = await Promise.all([api.get('/tasks', { params: { from, to } }), api.get('/subjects')]);
      setTasks(t.data);
      setSubjects(s.data);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }, [days, toast]);
  useEffect(() => { load(); }, [load]);

  const byDay = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      const k = dayKey(t.dueDate);
      (map[k] ||= []).push(t);
    });
    // exams from subjects show on the calendar too
    subjects.forEach((s) => {
      if (!s.examDate) return;
      const k = dayKey(s.examDate);
      (map[k] ||= []).push({ _exam: true, _id: `exam-${s._id}`, title: `${s.name} exam`, subject: s });
    });
    return map;
  }, [tasks, subjects]);

  const todayKey = dayKey(new Date());
  const selectedItems = byDay[selected] || [];

  const move = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  const toggle = async (task) => {
    try {
      await api.put(`/tasks/${task._id}`, { status: task.status === 'completed' ? 'pending' : 'completed' });
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const save = async (data) => {
    try {
      if (editing === 'new') await api.post('/tasks', data);
      else await api.put(`/tasks/${editing._id}`, data);
      toast(editing === 'new' ? 'Task added' : 'Task updated');
      setEditing(null);
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="muted">See all deadlines and exams at a glance.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" /> Task on {new Date(`${selected}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</button>
      </div>

      <div className="grid-calendar">
        <div className="card">
          <div className="cal-head">
            <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous month"><Icon name="chevronLeft" /></button>
            <h3>{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
            <button className="icon-btn" onClick={() => move(1)} aria-label="Next month"><Icon name="chevronRight" /></button>
            <button className="btn btn-ghost btn-sm" onClick={() => {
              const d = new Date();
              setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
              setSelected(todayKey);
            }}>Today</button>
          </div>
          <div className="cal-grid">
            {WEEKDAYS.map((w) => <div key={w} className="cal-wd">{w}</div>)}
            {days.map((d) => {
              const k = dayKey(d);
              const items = byDay[k] || [];
              const other = d.getMonth() !== cursor.getMonth();
              return (
                <button key={k}
                  className={`cal-day ${other ? 'other' : ''} ${k === todayKey ? 'today' : ''} ${k === selected ? 'selected' : ''}`}
                  onClick={() => setSelected(k)}>
                  <span className="cal-num">{d.getDate()}</span>
                  <div className="cal-items">
                    {items.slice(0, 3).map((t) => (
                      <span key={t._id}
                        className={`cal-pill ${t.status === 'completed' ? 'done' : ''} ${t._exam ? 'exam' : ''}`}
                        style={{ '--c': t.subject?.color || '#94a3b8' }}>
                        {t.title}
                      </span>
                    ))}
                    {items.length > 3 && <span className="cal-more">+{items.length - 3} more</span>}
                  </div>
                  {items.length > 0 && <span className="cal-dots">{items.slice(0, 4).map((t) => <i key={t._id} style={{ background: t.subject?.color || '#94a3b8' }} />)}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>{new Date(`${selected}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          </div>
          {selectedItems.length ? (
            <div className="task-list">
              {selectedItems.map((t) =>
                t._exam ? (
                  <div key={t._id} className="exam-row" style={{ '--c': t.subject.color }}>
                    <Icon name="target" size={16} /> {t.title}
                  </div>
                ) : (
                  <TaskItem key={t._id} task={t} onToggle={toggle} onEdit={setEditing} compact />
                )
              )}
            </div>
          ) : (
            <p className="empty">Nothing scheduled.</p>
          )}
        </div>
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'New task' : 'Edit task'} onClose={() => setEditing(null)}>
          <TaskForm
            initial={editing === 'new' ? null : editing}
            defaultDate={new Date(`${selected}T18:00:00`)}
            subjects={subjects}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
