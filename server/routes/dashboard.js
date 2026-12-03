const express = require('express');
const Task = require('../models/Task');
const StudySession = require('../models/StudySession');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(protect);

const DAY = 24 * 60 * 60 * 1000;

// The browser sends its timezone offset (new Date().getTimezoneOffset()), e.g. India = -330.
function tzHelpers(offsetMin) {
  const offset = Number.isFinite(offsetMin) ? offsetMin : 0;
  const sign = offset <= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const tzString = `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;

  // Start of the user's local day containing `ms`, returned as a UTC Date
  const startOfDay = (ms) => {
    const local = new Date(ms - offset * 60000);
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + offset * 60000);
  };
  // YYYY-MM-DD key in the user's local time
  const key = (d) => new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
  return { tzString, startOfDay, key };
}

// GET /api/dashboard?tz=-330
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { tzString, startOfDay, key } = tzHelpers(parseInt(req.query.tz, 10));

    const now = Date.now();
    const todayStart = startOfDay(now);
    const tomorrowStart = new Date(todayStart.getTime() + DAY);
    const sevenDaysAgo = new Date(todayStart.getTime() - 6 * DAY);
    // Monday of the current week
    const localDow = new Date(`${key(todayStart)}T00:00:00Z`).getUTCDay();
    const weekStart = new Date(todayStart.getTime() - ((localDow + 6) % 7) * DAY);
    const eightWeeksAgo = new Date(weekStart.getTime() - 7 * 7 * DAY);
    const thirtyDaysAgo = new Date(todayStart.getTime() - 29 * DAY);
    const sixtyDaysAgo = new Date(todayStart.getTime() - 60 * DAY);

    const [statusAgg, overdue, sessionsByDay, completedByDay, bySubject, upcoming, todayTasks] =
      await Promise.all([
        Task.aggregate([{ $match: { user: userId } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
        Task.countDocuments({ user: userId, status: { $ne: 'completed' }, dueDate: { $lt: todayStart } }),
        StudySession.aggregate([
          { $match: { user: userId, date: { $gte: sixtyDaysAgo } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: tzString } },
              minutes: { $sum: '$durationMinutes' },
            },
          },
        ]),
        Task.aggregate([
          { $match: { user: userId, status: 'completed', completedAt: { $gte: sixtyDaysAgo } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: tzString } },
              n: { $sum: 1 },
            },
          },
        ]),
        StudySession.aggregate([
          { $match: { user: userId, date: { $gte: thirtyDaysAgo } } },
          { $group: { _id: '$subject', minutes: { $sum: '$durationMinutes' } } },
          { $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 's' } },
          { $unwind: { path: '$s', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              subjectId: '$_id',
              name: { $ifNull: ['$s.name', 'General'] },
              color: { $ifNull: ['$s.color', '#94a3b8'] },
              minutes: 1,
            },
          },
          { $sort: { minutes: -1 } },
        ]),
        Task.find({ user: userId, status: { $ne: 'completed' }, dueDate: { $gte: todayStart } })
          .populate('subject', 'name color')
          .sort({ dueDate: 1 })
          .limit(6),
        Task.find({ user: userId, dueDate: { $gte: todayStart, $lt: tomorrowStart } })
          .populate('subject', 'name color')
          .sort({ status: 1, priority: 1 }),
      ]);

    const counts = Object.fromEntries(statusAgg.map((s) => [s._id, s.n]));
    const total = statusAgg.reduce((a, s) => a + s.n, 0);
    const completed = counts.completed || 0;

    const minutesMap = Object.fromEntries(sessionsByDay.map((d) => [d._id, d.minutes]));
    const doneMap = Object.fromEntries(completedByDay.map((d) => [d._id, d.n]));

    // Last 7 days (daily)
    const last7Days = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sevenDaysAgo.getTime() + i * DAY);
      const k = key(d);
      last7Days.push({ date: k, minutes: minutesMap[k] || 0, completed: doneMap[k] || 0 });
    }

    // Last 8 weeks (weekly)
    const last8Weeks = [];
    for (let w = 0; w < 8; w += 1) {
      const ws = new Date(eightWeeksAgo.getTime() + w * 7 * DAY);
      let minutes = 0;
      let done = 0;
      for (let i = 0; i < 7; i += 1) {
        const k = key(new Date(ws.getTime() + i * DAY));
        minutes += minutesMap[k] || 0;
        done += doneMap[k] || 0;
      }
      last8Weeks.push({ weekStart: key(ws), minutes, completed: done });
    }

    // Study streak: consecutive days (ending today or yesterday) with study time
    let streak = 0;
    let cursor = minutesMap[key(todayStart)] ? todayStart : new Date(todayStart.getTime() - DAY);
    while (minutesMap[key(cursor)]) {
      streak += 1;
      cursor = new Date(cursor.getTime() - DAY);
    }

    const todayMinutes = minutesMap[key(todayStart)] || 0;
    let weekMinutes = 0;
    for (let i = 0; i < 7; i += 1) weekMinutes += minutesMap[key(new Date(weekStart.getTime() + i * DAY))] || 0;

    res.json({
      summary: {
        totalTasks: total,
        completed,
        pending: counts.pending || 0,
        inProgress: counts['in-progress'] || 0,
        overdue,
        completionRate: total ? Math.round((completed / total) * 100) : 0,
        todayMinutes,
        weekMinutes,
        dailyGoalMinutes: req.user.dailyGoalMinutes,
        streak,
      },
      last7Days,
      last8Weeks,
      bySubject,
      upcoming,
      todayTasks,
    });
  })
);

module.exports = router;
