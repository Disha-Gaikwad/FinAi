/**
 * Seed script — creates a demo user with sample data
 * Usage: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Expense = require('./models/Expense');
const Goal = require('./models/Goal');
const Insight = require('./models/Insight');

const DEMO_EMAIL = 'demo@finai.app';
const DEMO_PASSWORD = 'demo123';

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing demo user
    const existing = await User.findOne({ email: DEMO_EMAIL });
    if (existing) {
      await Expense.deleteMany({ user: existing._id });
      await Goal.deleteMany({ user: existing._id });
      await Insight.deleteMany({ user: existing._id });
      await User.deleteOne({ _id: existing._id });
      console.log('🗑  Cleared existing demo user');
    }

    // Create user
    const user = await User.create({
      name: 'Arjun Sharma',
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      monthlyBudget: 15000,
      financialHealthScore: 62,
      currency: 'INR',
      theme: 'dark',
    });
    console.log('👤 Demo user created:', DEMO_EMAIL, '/', DEMO_PASSWORD);

    // Generate expenses for current month + last month
    const now = new Date();
    const expenses = [];

    const addExpense = (title, amount, category, type, daysAgo, notes = '') => {
      const date = new Date(now);
      date.setDate(date.getDate() - daysAgo);
      const dayOfWeek = date.getDay();
      const behaviorTags = [];
      if (dayOfWeek === 0 || dayOfWeek === 6) behaviorTags.push('weekend');
      expenses.push({ user: user._id, title, amount, category, type, date, notes, behaviorTags, source: 'manual' });
    };

    // This month expenses
    addExpense('Swiggy dinner', 420, 'food', 'expense', 1);
    addExpense('Zomato lunch', 280, 'food', 'expense', 2);
    addExpense('Uber to college', 85, 'transport', 'expense', 2);
    addExpense('Movie tickets', 600, 'entertainment', 'expense', 3);
    addExpense('Semester books', 1200, 'education', 'expense', 4);
    addExpense('Mess fees', 3500, 'food', 'expense', 5);
    addExpense('Metro pass', 500, 'transport', 'expense', 5);
    addExpense('Weekend outing', 1500, 'entertainment', 'expense', 6); // weekend
    addExpense('Coffee with friends', 380, 'food', 'expense', 7); // weekend
    addExpense('Grocery run', 650, 'food', 'expense', 8);
    addExpense('Electricity bill', 800, 'utilities', 'expense', 9);
    addExpense('Headphones', 1299, 'shopping', 'expense', 10);
    addExpense('Internship stipend', 8000, 'other', 'income', 1);
    addExpense('Part-time work', 3000, 'other', 'income', 10);
    addExpense('Monthly savings', 2000, 'savings', 'saving', 5);
    addExpense('SIP investment', 1000, 'savings', 'saving', 8);

    // Last month
    addExpense('Last month mess', 3500, 'food', 'expense', 35);
    addExpense('Last month outing', 2200, 'entertainment', 'expense', 38);
    addExpense('Rent contribution', 4000, 'rent', 'expense', 40);
    addExpense('Freelance income', 5000, 'other', 'income', 35);
    addExpense('Last month savings', 1500, 'savings', 'saving', 38);

    await Expense.insertMany(expenses);
    console.log(`💳 ${expenses.length} expenses created`);

    // Goals
    await Goal.insertMany([
      {
        user: user._id,
        title: 'New Laptop',
        description: 'MacBook Air M2 for college projects',
        targetAmount: 90000,
        savedAmount: 22000,
        category: 'gadget',
        emoji: '💻',
        deadline: new Date(now.getFullYear(), now.getMonth() + 6, 1),
        status: 'active',
        monthlySavingsRequired: 11333,
        aiSuggestions: 'Consider buying a refurbished model to save ₹15-20k. Set up an auto-transfer of ₹500/week to reach your goal faster!',
      },
      {
        user: user._id,
        title: 'Goa Trip',
        description: 'Summer trip with friends',
        targetAmount: 12000,
        savedAmount: 4500,
        category: 'travel',
        emoji: '✈️',
        deadline: new Date(now.getFullYear(), now.getMonth() + 3, 1),
        status: 'active',
        monthlySavingsRequired: 2500,
        aiSuggestions: 'Book trains early for 40% savings. Travel mid-week for cheaper hotel rates!',
      },
      {
        user: user._id,
        title: 'Emergency Fund',
        description: '3 months of expenses as buffer',
        targetAmount: 30000,
        savedAmount: 30000,
        category: 'emergency',
        emoji: '🛡️',
        status: 'completed',
        monthlySavingsRequired: 0,
      },
    ]);
    console.log('🎯 3 goals created');

    // Insights
    await Insight.insertMany([
      {
        user: user._id,
        type: 'behavioral',
        title: 'Weekend Spending is 3× Higher',
        content: 'You spend ₹1,940 on average during weekends vs ₹623 on weekdays. That\'s a 3× spike! Consider setting a weekend budget of ₹1,000 to stay on track.',
        severity: 'warning',
        relatedCategory: 'entertainment',
        isRead: false,
      },
      {
        user: user._id,
        type: 'behavioral',
        title: 'Food is Your Biggest Category',
        content: 'Food & dining accounts for 38% of your monthly spend at ₹5,230. Cooking 3 days a week could save you ₹800-1,200 monthly.',
        severity: 'info',
        relatedCategory: 'food',
        isRead: false,
      },
      {
        user: user._id,
        type: 'achievement',
        title: 'Emergency Fund Complete! 🏆',
        content: 'You\'ve fully funded your emergency fund with ₹30,000. That\'s 3 months of expenses covered — a huge financial milestone!',
        severity: 'success',
        relatedCategory: 'savings',
        isRead: true,
      },
      {
        user: user._id,
        type: 'warning',
        title: 'Entertainment Spend Spiking',
        content: 'Entertainment expenses jumped 65% this month compared to last month. The movie tickets and weekend outings added up quickly. Try 1 free outing per week!',
        severity: 'danger',
        relatedCategory: 'entertainment',
        isRead: false,
      },
    ]);
    console.log('🧠 4 insights created');

    console.log('\n🎉 Seed complete!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 Email:    ${DEMO_EMAIL}`);
    console.log(`🔑 Password: ${DEMO_PASSWORD}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
