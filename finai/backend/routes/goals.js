const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const { protect } = require('../middleware/auth');
const { chat } = require('../utils/ai');

router.use(protect);

// @route GET /api/goals
router.get('/', async (req, res) => {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, goals });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/goals
router.post('/', async (req, res) => {
  try {
    const { title, description, targetAmount, deadline, category, emoji, savedAmount } = req.body;

    let monthlySavingsRequired = 0;
    if (deadline) {
      const months = Math.max(1, Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24 * 30)));
      const remaining = Math.max(0, targetAmount - (savedAmount || 0));
      monthlySavingsRequired = Math.round(remaining / months);
    }

    const goal = await Goal.create({
      user: req.user._id,
      title, description, targetAmount, deadline,
      category, emoji: emoji || '🎯',
      savedAmount: savedAmount || 0,
      monthlySavingsRequired,
    });

    // Generate AI suggestion (non-blocking)
    try {
      const prompt = `A student has set a savings goal: "${title}" costing Rs.${targetAmount}. 
They currently have Rs.${savedAmount || 0} saved. 
Give a brief, encouraging 2-sentence tip on how to reach this goal faster. Be practical and student-friendly. Keep it under 60 words.`;
      
      const suggestion = await chat(prompt);
      goal.aiSuggestions = suggestion;
      await goal.save();
    } catch (aiErr) {
      console.error('AI suggestion skipped:', aiErr.message);
    }

    res.status(201).json({ success: true, goal });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route PUT /api/goals/:id
router.put('/:id', async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    const updated = await Goal.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (updated.savedAmount >= updated.targetAmount && updated.status !== 'completed') {
      updated.status = 'completed';
      await updated.save();
    }
    res.json({ success: true, goal: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/goals/:id/contribute
router.post('/:id/contribute', async (req, res) => {
  try {
    const { amount } = req.body;
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    goal.savedAmount = Math.min(goal.savedAmount + parseFloat(amount), goal.targetAmount);
    if (goal.savedAmount >= goal.targetAmount) goal.status = 'completed';
    await goal.save();
    res.json({ success: true, goal });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route DELETE /api/goals/:id
router.delete('/:id', async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, message: 'Goal deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
