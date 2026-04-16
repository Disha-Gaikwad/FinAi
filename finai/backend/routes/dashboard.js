const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Expense = require('../models/Expense');
const Goal = require('../models/Goal');
const Insight = require('../models/Insight');

router.use(protect);

// @route GET /api/dashboard
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [monthExpenses, goals, recentInsights, categoryStats] = await Promise.all([
      Expense.find({
        user: req.user._id,
        date: { $gte: monthStart, $lte: monthEnd },
      }),
      Goal.find({ user: req.user._id, status: 'active' }).limit(3),
      Insight.find({ user: req.user._id, isRead: false }).sort({ createdAt: -1 }).limit(3),
      Expense.aggregate([
        {
          $match: {
            user: req.user._id,
            type: 'expense',
            date: { $gte: monthStart, $lte: monthEnd },
          },
        },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const totalExpenses = monthExpenses
      .filter((e) => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalSavings = monthExpenses
      .filter((e) => e.type === 'saving')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalIncome = monthExpenses
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);

    const budget = req.user.monthlyBudget || 0;
    const remaining = budget - totalExpenses;

    // Monthly runway (days money will last)
    const dailySpend = totalExpenses / now.getDate();
    const runway = dailySpend > 0 ? Math.floor(remaining / dailySpend) : 30;

    res.json({
      success: true,
      dashboard: {
        totalExpenses,
        totalSavings,
        totalIncome,
        budget,
        remaining,
        runway: Math.max(0, runway),
        categoryStats,
        activeGoals: goals,
        recentInsights,
        transactionCount: monthExpenses.length,
        savingsRate:
          totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
