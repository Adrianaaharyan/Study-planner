const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) throw new HttpError(400, 'Name, email and password are required');
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) throw new HttpError(409, 'An account with this email already exists');

    const user = await User.create({ name, email, password });
    res.status(201).json({ token: signToken(user._id), user });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new HttpError(400, 'Email and password are required');

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      throw new HttpError(401, 'Invalid email or password');
    }
    res.json({ token: signToken(user._id), user });
  })
);

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: req.user }));

// PUT /api/auth/me  — update profile / daily goal
router.put(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const { name, dailyGoalMinutes, password } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (name !== undefined) user.name = name;
    if (dailyGoalMinutes !== undefined) user.dailyGoalMinutes = dailyGoalMinutes;
    if (password) {
      if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
      user.password = password;
    }
    await user.save();
    res.json({ user });
  })
);

module.exports = router;
