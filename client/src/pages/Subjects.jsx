import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { daysUntil, formatDate, formatMinutes, toDateInput } from '../utils/date.js';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#84cc16'];

function SubjectForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    color: initial?.color || COLORS[0],
    weeklyGoalHours: initial?.weeklyGoalHours ?? 5,
    examDate: toDateInput(initial?.examDate),
    notes: initial?.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        ...form,
        weeklyGoalHours: Number(form.weeklyGoalHours),
        examDate: form.examDate ? new Date(`${form.examDate}T09:00:00`).toISOString() : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span>Subject name *</span>
        <input required autoFocus maxLength={80} value={form.name} onChange={set('name')} placeholder="e.g. Operating Systems" />
      </label>
      <div className="field">
        <span>Colour</span>
        <div className="swatches">
          {COLORS.map((c) => (
            <button type="button" key={c} className={`swatch ${form.color === c ? 'on' : ''}`}
              style={{ background: c }} onClick={() => setForm({ ...form, color: c })} aria-label={`Colour ${c}`} />
          ))}
        </div>
      </div>
      <div className="grid-2">
        <label className="field">
          <span>Weekly study goal (hours)</span>
          <input type="number" min="0" max="168" step="0.5" value={form.weeklyGoalHours} onChange={set('weeklyGoalHours')} />
        </label>
        <label className="field">
          <span>Exam date</span>
          <input type="date" value={form.examDate} onChange={set('examDate')} />
        </label>
      </div>
      <label className="field">
        <span>Study plan / notes</span>
        <textarea rows={4} maxLength={1000} value={form.notes} onChange={set('notes')}
          placeholder="Topics to cover, chapters, resources, strategy…" />
      </label>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : initial ? 'Save changes' : 'Add subject'}</button>
      </div>
    </form>
  );
}

export default function Subjects() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api.get('/subjects')
      .then((r) => setSubjects(r.data))
      .catch((e) => toast(errorMessage(e), 'error'))
      .finally(() => setLoading(false));
  }, [toast]);
  useEffect(load, [load]);

  const save = async (data) => {
    try {
      if (editing === 'new') await api.post('/subjects', data);
      else await api.put(`/subjects/${editing._id}`, data);
      toast(editing === 'new' ? 'Subject added' : 'Subject updated');
      setEditing(null);
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete "${s.name}"? Its tasks and sessions will be kept but unlinked.`)) return;
    try {
      await api.delete(`/subjects/${s._id}`);
      toast('Subject deleted');
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Study Plans</h1>
          <p className="muted">Create a plan for each subject with a weekly goal and exam date.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" /> New subject</button>
      </div>

      {loading ? (
        <div className="page-center"><div className="spinner" /></div>
      ) : subjects.length === 0 ? (
        <div className="card empty-state">
          <Icon name="book" size={32} />
          <p>No subjects yet. Add the subjects you're studying this semester.</p>
          <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" /> Add subject</button>
        </div>
      ) : (
        <div className="subject-grid">
          {subjects.map((s) => {
            const goalMin = s.weeklyGoalHours * 60;
            const pct = goalMin ? Math.min(100, Math.round((s.minutesThisWeek / goalMin) * 100)) : 0;
            const taskPct = s.taskCount ? Math.round((s.completedCount / s.taskCount) * 100) : 0;
            const exam = daysUntil(s.examDate);
            return (
              <div key={s._id} className="card subject-card" style={{ '--subject': s.color }}>
                <div className="subject-top">
                  <h3><i className="dot" style={{ background: s.color }} />{s.name}</h3>
                  <div className="task-actions">
                    <button className="icon-btn" onClick={() => setEditing(s)} title="Edit"><Icon name="edit" size={16} /></button>
                    <button className="icon-btn danger" onClick={() => remove(s)} title="Delete"><Icon name="trash" size={16} /></button>
                  </div>
                </div>

                {s.examDate && (
                  <div className={`exam ${exam !== null && exam <= 7 && exam >= 0 ? 'soon' : ''}`}>
                    <Icon name="target" size={14} />
                    Exam {formatDate(s.examDate)} ·{' '}
                    {exam > 0 ? `${exam} days left` : exam === 0 ? 'today!' : 'finished'}
                  </div>
                )}

                <div className="metric">
                  <div className="row-between">
                    <small>This week</small>
                    <small><b>{formatMinutes(s.minutesThisWeek)}</b> / {s.weeklyGoalHours}h</small>
                  </div>
                  <div className="bar"><i style={{ width: `${pct}%`, background: s.color }} /></div>
                </div>
                <div className="metric">
                  <div className="row-between">
                    <small>Tasks</small>
                    <small><b>{s.completedCount}</b> / {s.taskCount} done</small>
                  </div>
                  <div className="bar"><i style={{ width: `${taskPct}%`, background: 'var(--good)' }} /></div>
                </div>

                {s.notes && <p className="notes">{s.notes}</p>}
                <Link className="link" to={`/tasks?subject=${s._id}`}>View tasks →</Link>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'New subject' : 'Edit subject'} onClose={() => setEditing(null)}>
          <SubjectForm initial={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}
