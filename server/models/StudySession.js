const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    date: { type: Date, required: true, default: Date.now },
    durationMinutes: { type: Number, required: true, min: 1, max: 1440 },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('StudySession', studySessionSchema);
