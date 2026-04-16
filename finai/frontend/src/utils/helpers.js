export const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatRelative = (date) => {
  const d = new Date(date);
  const now = new Date();
  const diff = now - d;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(date);
};

export const CATEGORY_ICONS = {
  food: '🍔',
  transport: '🚗',
  entertainment: '🎬',
  education: '📚',
  shopping: '🛍️',
  health: '💊',
  utilities: '💡',
  rent: '🏠',
  savings: '💰',
  other: '📦',
};

export const CATEGORY_COLORS = {
  food: '#ff8c42',
  transport: '#4fc3f7',
  entertainment: '#7c6eff',
  education: '#00e5a0',
  shopping: '#ff5a7e',
  health: '#56cfe1',
  utilities: '#ffd166',
  rent: '#ef233c',
  savings: '#00e5a0',
  other: '#9898bb',
};

export const CATEGORY_OPTIONS = [
  { value: 'food', label: 'Food & Drinks' },
  { value: 'transport', label: 'Transport' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'education', label: 'Education' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'health', label: 'Health' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'rent', label: 'Rent' },
  { value: 'savings', label: 'Savings' },
  { value: 'other', label: 'Other' },
];

export const GOAL_CATEGORIES = [
  { value: 'gadget', label: 'Gadget', emoji: '📱' },
  { value: 'travel', label: 'Travel', emoji: '✈️' },
  { value: 'education', label: 'Education', emoji: '🎓' },
  { value: 'emergency', label: 'Emergency', emoji: '🛡️' },
  { value: 'vehicle', label: 'Vehicle', emoji: '🚗' },
  { value: 'lifestyle', label: 'Lifestyle', emoji: '✨' },
  { value: 'other', label: 'Other', emoji: '🎯' },
];

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const getCurrentMonthYear = () => {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
};