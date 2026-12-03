const express = require('express');
const StudySession = require('../models/StudySession');
const Subject = require('../models/Subject');
const { protect } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();
router.use(protect);

const ALLOWED = ['subject', 'task', 'date', 'durationMinutes', 'notes'];
const pick = (body) => {
  const out = Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));
  if (out.subject === '') out.subject = null;
  if (out.task === '') out.task = null;
  return out;
};

async function checkSubject(userId, subjectId) {
  if (!subjectId) return;
  if (!(await Subject.exists({ _id: subjectId, user: userId }))) {
    throw new HttpError(400, 'Subject not found');
  }
}

// GET /api/sessions?from=&to=&subject=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { from, to, subject } = req.query;
    const filter = { user: req.user._id };
    if (subject) filter.subject = subject;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }
    const sessions = await StudySession.find(filter)
      .populate('subject', 'name color')
      .populate('task', 'title')
      .sort({ date: -1 })
      .limit(500);
    res.json(sessions);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = pick(req.body);
    await checkSubject(req.user._id, data.subject);
    const session = await StudySession.create({ ...data, user: req.user._id });
    await session.populate('subject', 'name color');
    res.status(201).json(session);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = pick(req.body);
    await checkSubject(req.user._id, data.subject);
    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      data,
      { new: true, runValidators: true }
    ).populate('subject', 'name color');
    if (!session) throw new HttpError(404, 'Session not found');
    res.json(session);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const session = await StudySession.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!session) throw new HttpError(404, 'Session not found');
    res.json({ message: 'Session deleted', id: session._id });
  })
);

module.exports = router;
