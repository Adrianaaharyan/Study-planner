const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    type: { type: String, enum: ['task', 'assignment', 'exam', 'revision'], default: 'task' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
    dueDate: { type: Date },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Keep completedAt in sync with status
taskSchema.pre('save', function syncCompleted(next) {
  if (this.isModified('status')) {
    this.completedAt = this.status === 'completed' ? this.completedAt || new Date() : null;
  }
  next();
});

module.exports = mongoose.model('Task', taskSchema);
