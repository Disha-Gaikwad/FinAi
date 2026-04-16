const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be positive'],
    },
    savedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deadline: {
      type: Date,
    },
    category: {
      type: String,
      enum: ['gadget', 'travel', 'education', 'emergency', 'vehicle', 'lifestyle', 'other'],
      default: 'other',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'paused'],
      default: 'active',
    },
    emoji: {
      type: String,
      default: '🎯',
    },
    aiSuggestions: {
      type: String,
      default: '',
    },
    monthlySavingsRequired: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Calculate progress percentage
goalSchema.virtual('progressPercent').get(function () {
  if (this.targetAmount === 0) return 0;
  return Math.min(Math.round((this.savedAmount / this.targetAmount) * 100), 100);
});

// Calculate remaining amount
goalSchema.virtual('remainingAmount').get(function () {
  return Math.max(this.targetAmount - this.savedAmount, 0);
});

goalSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Goal', goalSchema);
