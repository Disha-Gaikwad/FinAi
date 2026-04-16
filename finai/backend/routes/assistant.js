const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { chat, chatJSON } = require('../utils/ai');
const Expense = require('../models/Expense');
const Goal = require('../models/Goal');

router.use(protect);

// @route POST /api/assistant/chat
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message is required' });

    console.log('Assistant request from:', req.user.name, '| Message:', message.substring(0, 50));

    // Check Groq key exists
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ success: false, message: 'GROQ_API_KEY not set in .env file' });
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let recentExpenses = [];
    let goals = [];
    try {
      [recentExpenses, goals] = await Promise.all([
        Expense.find({ user: req.user._id, date: { $gte: monthStart } }).sort({ date: -1 }).limit(10),
        Goal.find({ user: req.user._id, status: 'active' }),
      ]);
    } catch (dbErr) {
      console.error('DB fetch error:', dbErr.message);
    }

    const totalExpenses = recentExpenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const totalSavings  = recentExpenses.filter(e => e.type === 'saving').reduce((s, e) => s + e.amount, 0);

    const systemPrompt = `You are FinAi, a friendly personal finance assistant for Indian students.
User: ${req.user.name}
Monthly Budget: Rs.${req.user.monthlyBudget || 'not set'}
This month expenses: Rs.${totalExpenses}
This month savings: Rs.${totalSavings}
Active goals: ${goals.map(g => `${g.title} (Rs.${g.savedAmount}/Rs.${g.targetAmount})`).join(', ') || 'None'}

Be concise, friendly, use Indian context (Rs., UPI, Indian brands).
When asked about expensive products suggest cheaper alternatives.
Keep responses under 150 words.`;

    console.log('Calling Groq API...');
    const reply = await chat(message, systemPrompt, conversationHistory.slice(-6));
    console.log('Groq replied successfully');

    res.json({ success: true, reply });

  } catch (err) {
    console.error('ASSISTANT ERROR FULL:', err);
    console.error('Error name:', err.name);
    console.error('Error message:', err.message);
    console.error('Error status:', err.status);
    res.status(500).json({ 
      success: false, 
      message: 'AI assistant temporarily unavailable',
      debug: err.message 
    });
  }
});

// @route POST /api/assistant/product-alternatives
router.post('/product-alternatives', async (req, res) => {
  try {
    const { productName, maxBudget } = req.body;
    if (!productName) return res.status(400).json({ success: false, message: 'Product name required' });

    console.log('Finding alternatives for:', productName);

    const prompt = `A student in India wants to buy "${productName}"${maxBudget ? ` with budget Rs.${maxBudget}` : ''}.
Suggest alternatives. Return ONLY this JSON:
{
  "originalProduct": { "name": "${productName}", "price": 50000, "priceDisplay": "Rs.50,000" },
  "alternatives": [
    { "name": "Budget Option", "price": 15000, "priceDisplay": "Rs.15,000", "tier": "budget", "pros": ["affordable","good battery"], "cons": ["basic camera"], "rating": 4.0 },
    { "name": "Mid Option", "price": 25000, "priceDisplay": "Rs.25,000", "tier": "mid", "pros": ["great display","fast"], "cons": ["average camera"], "rating": 4.2 },
    { "name": "Premium Option", "price": 40000, "priceDisplay": "Rs.40,000", "tier": "premium", "pros": ["best performance","great camera"], "cons": ["expensive"], "rating": 4.5 }
  ],
  "recommendation": "Go for the mid option for best value",
  "savingTip": "Buy during sale events like Flipkart Big Billion Days"
}`;

    const data = await chatJSON(prompt, '', 900);
    res.json({ success: true, data });

  } catch (err) {
    console.error('ALTERNATIVES ERROR:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;