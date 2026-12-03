import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { isOverdue } from '../utils/date.js';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
];

export default function Tasks() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState(params.get('subject') || '');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(params.get('new') ? 'new' : null);

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([api.get('/tasks'), api.get('/subjects')]);
      setTasks(t.data);
      setSubjects(s.data);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const closeModal = () => {
    setEditing(null);
    if (params.get('new')) {
      params.delete('new');
      setParams(params, { replace: true });
    }
  };

  const save = async (data) => {
    try {
      if (editing === 'new') {
        await api.post('/tasks', data);
        toast('Task added');
      } else {
        await api.put(`/tasks/${editing._id}`, data);
        toast('Task updated');
      }
      closeModal();
      load();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const toggle = async (task) => {
    const status = task.status === 'completed' ? 'pending' : 'completed';
    setTasks((ts) => ts.map((t) => (t._id === task._id ? { ...t, status } : t)));
    try {
      await api.put(`/tasks/${task._id}`, { status });
      if (status === 'completed') toast('Nice work! Task completed ✓');
    } catch (e) {
      toast(errorMessage(e), 'error');
      load();
    }
  };

  const remove = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      setTasks((ts) => ts.filter((t) => t._id !== task._id));
      toast('Task deleted');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const counts = useMemo(() => ({
    all: tasks.length,
    pending: tasks.filter((t) => t.status !== 'completed').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    overdue: tasks.filter(isOverdue).length,
  }), [tasks]);

  const visible = useMemo(() => tasks.filter((t) => {
    if (tab === 'pending' && t.status === 'completed') return false;
    if (tab === 'completed' && t.status !== 'completed') return false;
    if (tab === 'overdue' && !isOverdue(t)) return false;
    if (subjectFilter === 'none' && t.subject) return false;
    if (subjectFilter && subjectFilter !== 'none' && t.subject?._id !== subjectFilter) return false;
    if (typeFilter && t.type !== typeFilter) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [tasks, tab, subjectFilter, typeFilter, search]);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Tasks &amp; Assignments</h1>
          <p className="muted">Add, edit and track everything you need to get done.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" /> New task
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
                {t.label} <span className="count">{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <div className="filters">
            <div className="search">
              <Icon name="search" size={16} />
              <input placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              <option value="none">No subject</option>
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All types</option>
              <option value="task">Task</option>
              <option value="assignment">Assignment</option>
              <option value="exam">Exam</option>
              <option value="revision">Revision</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="page-center"><div className="spinner" /></div>
        ) : visible.length ? (
          <div className="task-list">
            {visible.map((t) => (
              <TaskItem key={t._id} task={t} onToggle={toggle} onEdit={setEditing} onDelete={remove} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Icon name="tasks" size={32} />
            <p>{tasks.length ? 'No tasks match these filters.' : 'No tasks yet — add your first one.'}</p>
            {!tasks.length && (
              <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" /> Add task</button>
            )}
          </div>
        )}
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'New task' : 'Edit task'} onClose={closeModal}>
          <TaskForm
            initial={editing === 'new' ? null : editing}
            subjects={subjects}
            onSubmit={save}
            onCancel={closeModal}
          />
        </Modal>
      )}
    </div>
  );
}
