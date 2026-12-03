const pad = (n) => String(n).padStart(2, '0');

// Date -> "YYYY-MM-DDTHH:mm" for <input type="datetime-local">
export function toDateTimeInput(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Date -> "YYYY-MM-DD" for <input type="date"> (local)
export function toDateInput(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Local YYYY-MM-DD key
export const dayKey = (value) => toDateInput(value);

export function formatDate(value, opts = {}) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...opts });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMinutes(min) {
  const m = Math.round(min || 0);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
}

// Human "due" label: "Today", "Tomorrow", "in 3 days", "2 days ago"
export function relativeDue(value) {
  if (!value) return '';
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((d - start) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return diff > 0 ? `in ${diff} days` : `${-diff} days ago`;
}

export const isOverdue = (task) =>
  task.status !== 'completed' && task.dueDate && new Date(task.dueDate) < new Date();

export function daysUntil(value) {
  if (!value) return null;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return Math.round((d - start) / 86400000);
}
