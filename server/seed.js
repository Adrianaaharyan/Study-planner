// Creates a demo account with sample subjects, tasks and study sessions.
// Usage: npm run seed      → login with demo@student.com / demo123
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Subject = require('./models/Subject');
const Task = require('./models/Task');
const StudySession = require('./models/StudySession');

const DAY = 86400000;
const daysFromNow = (n, hour = 18) => {
  const d = new Date(Date.now() + n * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function seed() {
  await connectDB(process.env.MONGO_URI);

  const email = 'demo@student.com';
  const old = await User.findOne({ email });
  if (old) {
    await Promise.all([
      Subject.deleteMany({ user: old._id }),
      Task.deleteMany({ user: old._id }),
      StudySession.deleteMany({ user: old._id }),
      User.deleteOne({ _id: old._id }),
    ]);
  }

  const user = await User.create({ name: 'Demo Student', email, password: 'demo123', dailyGoalMinutes: 120 });

  const subjects = await Subject.insertMany([
    { user: user._id, name: 'Data Structures', color: '#6366f1', weeklyGoalHours: 8, examDate: daysFromNow(21) },
    { user: user._id, name: 'Database Systems', color: '#10b981', weeklyGoalHours: 6, examDate: daysFromNow(25) },
    { user: user._id, name: 'Web Development', color: '#f59e0b', weeklyGoalHours: 5 },
    { user: user._id, name: 'Mathematics', color: '#ef4444', weeklyGoalHours: 4, examDate: daysFromNow(18) },
  ]);
  const [ds, db, web, math] = subjects;

  const tasks = [
    { subject: ds._id, title: 'Implement linked list operations', type: 'assignment', priority: 'high', dueDate: daysFromNow(2) },
    { subject: ds._id, title: 'Revise trees and graphs', type: 'revision', priority: 'medium', dueDate: daysFromNow(5) },
    { subject: ds._id, title: 'Sorting algorithms worksheet', type: 'task', priority: 'low', status: 'completed', dueDate: daysFromNow(-2) },
    { subject: db._id, title: 'ER diagram for library system', type: 'assignment', priority: 'high', dueDate: daysFromNow(0) },
    { subject: db._id, title: 'Normalization practice (1NF–3NF)', type: 'task', priority: 'medium', status: 'in-progress', dueDate: daysFromNow(3) },
    { subject: db._id, title: 'SQL joins quiz', type: 'exam', priority: 'high', status: 'completed', dueDate: daysFromNow(-4) },
    { subject: web._id, title: 'Build portfolio landing page', type: 'assignment', priority: 'medium', dueDate: daysFromNow(7) },
    { subject: web._id, title: 'Learn React hooks', type: 'task', priority: 'medium', status: 'completed', dueDate: daysFromNow(-1) },
    { subject: math._id, title: 'Probability problem set', type: 'assignment', priority: 'high', dueDate: daysFromNow(-1) },
    { subject: math._id, title: 'Mid-term exam', type: 'exam', priority: 'high', dueDate: daysFromNow(18, 10) },
    { subject: null, title: 'Plan next week schedule', type: 'task', priority: 'low', dueDate: daysFromNow(1) },
  ];
  for (const t of tasks) {
    // eslint-disable-next-line no-await-in-loop
    await Task.create({ ...t, user: user._id });
  }

  const sessions = [];
  for (let i = 0; i < 21; i += 1) {
    const perDay = i % 6 === 5 ? 0 : 1 + (i % 3);
    for (let j = 0; j < perDay; j += 1) {
      const s = subjects[(i + j) % subjects.length];
      sessions.push({
        user: user._id,
        subject: s._id,
        date: daysFromNow(-i, 9 + j * 3),
        durationMinutes: 25 + ((i * 7 + j * 13) % 70),
        notes: 'Focused study block',
      });
    }
  }
  await StudySession.insertMany(sessions);

  console.log(`Seeded: ${subjects.length} subjects, ${tasks.length} tasks, ${sessions.length} sessions`);
  console.log('Login with  demo@student.com / demo123');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
