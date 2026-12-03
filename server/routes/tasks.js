const express = require('express');
const Task = require('../models/Task');
const Subject = require('../models/Subject');
const { protect } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();
router.use(protect);

const ALLOWED = ['title', 'description', 'type', 'priority', 'status', 'dueDate', 'subject'];
const pick = (body) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));

async function checkSubject(userId, subjectId) {
  if (!subjectId) return;
  const ok = await Subject.exists({ _id: subjectId, user: userId });
  if (!ok) throw new HttpError(400, 'Subject not found');
}

// GET /api/tasks?status=pending&subject=<id>&type=assignment&from=YYYY-MM-DD&to=YYYY-MM-DD&search=text
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, subject, type, priority, from, to, search } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (subject) filter.subject = subject === 'none' ? null : subject;
    if (type) filter.type = type;
    if (priority) filter.priority = priority;
    if (from || to) {
      filter.dueDate = {};
      if (from) filter.dueDate.$gte = new Date(from);
      if (to) filter.dueDate.$lte = new Date(to);
    }
    if (search) filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

    const tasks = await Task.find(filter)
      .populate('subject', 'name color')
      .sort({ status: 1, dueDate: 1, createdAt: -1 });
    res.json(tasks);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = pick(req.body);
    if (data.subject === '') data.subject = null;
    if (data.dueDate === '') data.dueDate = null;
    await checkSubject(req.user._id, data.subject);
    const task = await Task.create({ ...data, user: req.user._id });
    await task.populate('subject', 'name color');
    res.status(201).json(task);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id }).populate(
      'subject',
      'name color'
    );
    if (!task) throw new HttpError(404, 'Task not found');
    res.json(task);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) throw new HttpError(404, 'Task not found');
    const data = pick(req.body);
    if (data.subject === '') data.subject = null;
    if (data.dueDate === '') data.dueDate = null;
    await checkSubject(req.user._id, data.subject);
    Object.assign(task, data);
    await task.save(); // triggers completedAt sync
    await task.populate('subject', 'name color');
    res.json(task);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) throw new HttpError(404, 'Task not found');
    res.json({ message: 'Task deleted', id: task._id });
  })
);

module.exports = router;
