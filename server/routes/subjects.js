const express = require('express');
const Subject = require('../models/Subject');
const Task = require('../models/Task');
const StudySession = require('../models/StudySession');
const { protect } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();
router.use(protect);

const ALLOWED = ['name', 'color', 'weeklyGoalHours', 'examDate', 'notes'];
const pick = (body) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));

// GET /api/subjects  — includes task counts and minutes studied this week
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const subjects = await Subject.find({ user: req.user._id }).sort({ name: 1 }).lean();

    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7)); // Monday

    const [taskAgg, sessionAgg] = await Promise.all([
      Task.aggregate([
        { $match: { user: req.user._id } },
        {
          $group: {
            _id: '$subject',
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
      ]),
      StudySession.aggregate([
        { $match: { user: req.user._id, date: { $gte: weekStart } } },
        { $group: { _id: '$subject', minutes: { $sum: '$durationMinutes' } } },
      ]),
    ]);

    const tMap = Object.fromEntries(taskAgg.map((t) => [String(t._id), t]));
    const sMap = Object.fromEntries(sessionAgg.map((s) => [String(s._id), s.minutes]));

    res.json(
      subjects.map((s) => ({
        ...s,
        taskCount: tMap[String(s._id)]?.total || 0,
        completedCount: tMap[String(s._id)]?.completed || 0,
        minutesThisWeek: sMap[String(s._id)] || 0,
      }))
    );
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const subject = await Subject.create({ ...pick(req.body), user: req.user._id });
    res.status(201).json(subject);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
    if (!subject) throw new HttpError(404, 'Subject not found');
    res.json(subject);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!subject) throw new HttpError(404, 'Subject not found');
    res.json(subject);
  })
);

// Deleting a subject keeps its tasks/sessions but unlinks them
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!subject) throw new HttpError(404, 'Subject not found');
    await Promise.all([
      Task.updateMany({ user: req.user._id, subject: subject._id }, { subject: null }),
      StudySession.updateMany({ user: req.user._id, subject: subject._id }, { subject: null }),
    ]);
    res.json({ message: 'Subject deleted', id: subject._id });
  })
);

module.exports = router;
