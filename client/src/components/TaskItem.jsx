import Icon from './Icon.jsx';
import { formatDateTime, isOverdue, relativeDue } from '../utils/date.js';

export default function TaskItem({ task, onToggle, onEdit, onDelete, compact = false }) {
  const done = task.status === 'completed';
  const overdue = isOverdue(task);

  return (
    <div className={`task-item ${done ? 'done' : ''}`}>
      <button
        className={`check ${done ? 'checked' : ''}`}
        onClick={() => onToggle?.(task)}
        aria-label={done ? 'Mark as pending' : 'Mark as completed'}
        title={done ? 'Mark as pending' : 'Mark as completed'}
      >
        {done && <Icon name="check" size={14} strokeWidth={3} />}
      </button>
      <div className="task-main">
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          {task.subject && (
            <span className="chip" style={{ '--chip': task.subject.color }}>
              <i style={{ background: task.subject.color }} />
              {task.subject.name}
            </span>
          )}
          {!compact && <span className={`tag tag-${task.type}`}>{task.type}</span>}
          <span className={`tag prio-${task.priority}`}>{task.priority}</span>
          {task.status === 'in-progress' && <span className="tag tag-progress">in progress</span>}
          {task.dueDate && (
            <span className={`due ${overdue ? 'overdue' : ''}`} title={formatDateTime(task.dueDate)}>
              <Icon name={overdue ? 'alert' : 'clock'} size={13} />
              {overdue ? 'Overdue · ' : ''}
              {relativeDue(task.dueDate)}
              {!compact && ` · ${formatDateTime(task.dueDate)}`}
            </span>
          )}
        </div>
      </div>
      {(onEdit || onDelete) && (
        <div className="task-actions">
          {onEdit && (
            <button className="icon-btn" onClick={() => onEdit(task)} title="Edit">
              <Icon name="edit" size={16} />
            </button>
          )}
          {onDelete && (
            <button className="icon-btn danger" onClick={() => onDelete(task)} title="Delete">
              <Icon name="trash" size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
