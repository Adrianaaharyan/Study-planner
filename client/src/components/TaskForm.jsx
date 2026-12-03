import { useState } from 'react';
import { toDateTimeInput } from '../utils/date.js';

const empty = {
  title: '',
  description: '',
  subject: '',
  type: 'task',
  priority: 'medium',
  status: 'pending',
  dueDate: '',
};

export default function TaskForm({ initial, subjects, onSubmit, onCancel, defaultDate }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...empty,
          ...initial,
          subject: initial.subject?._id || initial.subject || '',
          dueDate: toDateTimeInput(initial.dueDate),
        }
      : { ...empty, dueDate: defaultDate ? toDateTimeInput(defaultDate) : '' }
  );
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        title: form.title,
        description: form.description,
        subject: form.subject || null,
        type: form.type,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="form">
      <label className="field">
        <span>Title *</span>
        <input value={form.title} onChange={set('title')} required maxLength={120} autoFocus placeholder="e.g. Finish DBMS assignment 3" />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea value={form.description || ''} onChange={set('description')} rows={3} maxLength={1000} placeholder="Optional details" />
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Subject</span>
          <select value={form.subject} onChange={set('subject')}>
            <option value="">— None —</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Type</span>
          <select value={form.type} onChange={set('type')}>
            <option value="task">Task</option>
            <option value="assignment">Assignment</option>
            <option value="exam">Exam</option>
            <option value="revision">Revision</option>
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select value={form.priority} onChange={set('priority')}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select value={form.status} onChange={set('status')}>
            <option value="pending">Pending</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </div>
      <label className="field">
        <span>Deadline</span>
        <input type="datetime-local" value={form.dueDate} onChange={set('dueDate')} />
      </label>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add task'}
        </button>
      </div>
    </form>
  );
}
