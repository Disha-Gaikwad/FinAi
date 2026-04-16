const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'food',
        'transport',
        'entertainment',
        'education',
        'shopping',
        'health',
        'utilities',
        'rent',
        'savings',
        'other',
      ],
    },
    type: {
      type: String,
      enum: ['expense', 'saving', 'income'],
      default: 'expense',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    source: {
      type: String,
      enum: ['manual', 'sms', 'auto'],
      default: 'manual',
    },
    tags: [String],
    // AI-generated behavioral tags
    behaviorTags: {
      type: [String],
      enum: ['weekend', 'stress', 'peer-influence', 'impulse', 'planned', 'recurring'],
      default: [],
    },
    merchant: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
