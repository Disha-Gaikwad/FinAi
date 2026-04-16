const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { chatJSON } = require('../utils/ai');
const Expense = require('../models/Expense');
const Insight = require('../models/Insight');

router.use(protect);

// @route GET /api/insights
router.get('/', async (req, res) => {
  try {
    const insights = await Insight.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, insights });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/insights/generate
router.post('/generate', async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const expenses = await Expense.find({
      user: req.user._id,
      date: { $gte: thirtyDaysAgo },
      type: 'expense',
    }).sort({ date: 1 });

    if (expenses.length < 3) {
      return res.json({ success: true, message: 'Add more expenses to generate insights', insights: [] });
    }

    const expenseData = expenses.map(e => ({
      title: e.title,
      amount: e.amount,
      category: e.category,
      day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][e.date.getDay()],
    }));

    const totalByCategory = expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});

    const weekendTotal = expenses.filter(e => [0,6].includes(e.date.getDay())).reduce((s,e) => s+e.amount, 0);
    const weekdayTotal = expenses.filter(e => ![0,6].includes(e.date.getDay())).reduce((s,e) => s+e.amount, 0);

    const prompt = `Analyze this student's spending from the last 30 days and generate exactly 4 behavioral insights.

Expense data: ${JSON.stringify(expenseData)}
Category totals: ${JSON.stringify(totalByCategory)}
Weekend total: Rs.${weekendTotal}, Weekday total: Rs.${weekdayTotal}
Total transactions: ${expenses.length}

Return ONLY this JSON array, no other text:
[
  {"type":"behavioral","title":"Short title max 8 words","content":"2-3 sentence insight with numbers and actionable advice","severity":"info","relatedCategory":"category or empty"},
  {"type":"warning","title":"Short title","content":"insight","severity":"warning","relatedCategory":""},
  {"type":"achievement","title":"Short title","content":"insight","severity":"success","relatedCategory":""},
  {"type":"behavioral","title":"Short title","content":"insight","severity":"danger","relatedCategory":""}
]

Focus on: weekend vs weekday spending, top category, impulse indicators, positive behavior.
Use Rs. for currency. Be empathetic, student-friendly, specific with numbers.`;

    const insightData = await chatJSON(prompt, '', 1000);

    // Clear today's insights and save fresh ones
    await Insight.deleteMany({
      user: req.user._id,
      createdAt: { $gte: new Date(now - 24 * 60 * 60 * 1000) },
    });

    const savedInsights = await Insight.insertMany(
      insightData.map(insight => ({ user: req.user._id, ...insight }))
    );

    res.json({ success: true, insights: savedInsights });
  } catch (err) {
    console.error('Insight generation error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to generate insights. Please try again.' });
  }
});

// @route PUT /api/insights/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    await Insight.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isRead: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
