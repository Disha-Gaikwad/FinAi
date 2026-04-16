const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { chat } = require('../utils/ai');
const Expense = require('../models/Expense');

router.use(protect);

// Helper — extract amount from SMS text directly
function extractAmountFromSMS(sms) {
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([0-9,]+\.?[0-9]*)/i,
    /([0-9,]+\.?[0-9]*)\s*(?:rs\.?|inr|₹)/i,
    /debited.*?([0-9,]+\.?[0-9]*)/i,
    /credited.*?([0-9,]+\.?[0-9]*)/i,
    /amount.*?([0-9,]+\.?[0-9]*)/i,
  ];
  for (const p of patterns) {
    const m = sms.match(p);
    if (m) {
      const num = parseFloat(m[1].replace(/,/g, ''));
      if (num > 0) return num;
    }
  }
  return null;
}

function detectType(sms) {
  const lower = sms.toLowerCase();
  if (/credited|received|refund|cashback|added/.test(lower)) return 'income';
  return 'expense';
}

function detectCategory(sms) {
  const lower = sms.toLowerCase();
  if (/swiggy|zomato|food|restaurant|cafe|pizza|burger|hotel|mess/.test(lower)) return 'food';
  if (/uber|ola|metro|bus|petrol|fuel|rapido|cab|auto/.test(lower)) return 'transport';
  if (/netflix|amazon|hotstar|movie|cinema|game|spotify/.test(lower)) return 'entertainment';
  if (/college|school|course|book|tuition|fee|education/.test(lower)) return 'education';
  if (/amazon|flipkart|myntra|shopping|store|mall/.test(lower)) return 'shopping';
  if (/hospital|pharmacy|medicine|doctor|health|clinic/.test(lower)) return 'health';
  if (/electricity|water|bill|recharge|broadband|wifi/.test(lower)) return 'utilities';
  if (/rent|pg|hostel/.test(lower)) return 'rent';
  return 'other';
}

function extractMerchant(sms) {
  const patterns = [
    /(?:at|to|for|via)\s+([A-Za-z0-9 ]+?)(?:\s+on|\s+ref|\s+upi|\.|,|$)/i,
    /UPI[/-]([A-Za-z0-9]+)/i,
  ];
  for (const p of patterns) {
    const m = sms.match(p);
    if (m) return m[1].trim();
  }
  return 'Unknown';
}

// @route POST /api/sms/parse
router.post('/parse', async (req, res) => {
  try {
    const { smsText } = req.body;
    if (!smsText) return res.status(400).json({ success: false, message: 'SMS text required' });

    console.log('Parsing SMS:', smsText.substring(0, 100));

    // First try regex-based parsing (always works, no AI needed)
    const amount = extractAmountFromSMS(smsText);
    
    if (!amount) {
      return res.json({ 
        success: true, 
        isTransaction: false,
        message: 'No transaction amount found in this SMS' 
      });
    }

    const type     = detectType(smsText);
    const category = detectCategory(smsText);
    const merchant = extractMerchant(smsText);

    // Try AI to get a better title (optional — fallback to merchant if fails)
    let title = merchant;
    try {
      const aiPrompt = `This is a bank SMS: "${smsText}"
Give me just a short 3-5 word transaction title like "Swiggy Food Order" or "Uber Ride Payment".
Reply with ONLY the title, nothing else.`;
      const aiTitle = await chat(aiPrompt, '', [], 30);
      if (aiTitle && aiTitle.length < 60) title = aiTitle.trim();
    } catch {
      // keep regex title
    }

    const expense = await Expense.create({
      user: req.user._id,
      title,
      amount,
      category,
      type,
      date: new Date(),
      merchant,
      source: 'sms',
      notes: `Imported from SMS: ${smsText.substring(0, 100)}`,
    });

    console.log('✅ SMS expense created:', expense.title, expense.amount);
    res.json({ success: true, expense, parsed: { isTransaction: true, amount, type, category, merchant, title } });

  } catch (err) {
    console.error('SMS parse error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route POST /api/sms/parse-bulk
router.post('/parse-bulk', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Messages array required' });
    }

    const toInsert = [];
    for (const sms of messages.slice(0, 20)) {
      const amount = extractAmountFromSMS(sms);
      if (!amount) continue;

      toInsert.push({
        user: req.user._id,
        title: extractMerchant(sms) || 'SMS Transaction',
        amount,
        category: detectCategory(sms),
        type: detectType(sms),
        source: 'sms',
        merchant: extractMerchant(sms),
        date: new Date(),
      });
    }

    if (toInsert.length > 0) {
      await Expense.insertMany(toInsert);
    }

    res.json({ success: true, imported: toInsert.length, total: messages.length });
  } catch (err) {
    console.error('Bulk SMS error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;