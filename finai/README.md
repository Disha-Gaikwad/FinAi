# 💸 FinAi — AI-Powered Finance App for Students

> *Stop wondering where your money went.*

FinAi is a full-stack MERN app that helps students track expenses, understand spending behavior, and hit savings goals — powered by **Groq AI (100% free, no billing)**.

---

## ✨ Features

- 🔐 **Auth** — JWT signup / login
- 💳 **Expense Tracking** — manual entry with categories & types
- 📱 **SMS Import** — paste a bank SMS and AI auto-extracts the transaction
- 📊 **Dashboard** — donut chart, monthly bar chart, budget progress
- 🎯 **Savings Goals** — track progress, get AI tips, contribute money
- 🤖 **AI Assistant** — chat for advice + find affordable product alternatives
- 🧠 **Behavioral Insights** — AI detects weekend spikes, stress purchases, peer spending
- 🏆 **Health Score** — live 0–100 score updated on every transaction
- 🌙 **Dark / Light Mode**

---

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router v6, Chart.js, Axios |
| Backend | Node.js, Express, MongoDB, Mongoose |
| Auth | JWT + bcrypt |
| AI | **Groq (free)** — Llama 3 via groq-sdk |
| Styling | Pure CSS variables — no Tailwind needed |

---

## ✅ Prerequisites

Make sure these are installed on your computer:

| Tool | Download |
|------|----------|
| **Node.js** (v18+) | https://nodejs.org |
| **MongoDB Community** | https://www.mongodb.com/try/download/community |
| **Git** (optional) | https://git-scm.com |

> After installing MongoDB, start it:
> - **Windows**: It runs automatically as a service
> - **Mac**: `brew services start mongodb-community`
> - **Linux**: `sudo systemctl start mongod`

---

## 🚀 Setup & Run (Step by Step)

### 1. Get a FREE Groq API Key

1. Go to **https://console.groq.com**
2. Click **Sign Up** → use Google (no credit card needed)
3. Go to **API Keys** → **Create API Key**
4. Copy the key — you'll need it in step 3

---

### 2. Install dependencies

```bash
# From the root finai/ folder:
npm install          # installs concurrently
npm run install:all  # installs backend + frontend dependencies
```

---

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
```

Now open `backend/.env` in any text editor and fill in:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/finai
JWT_SECRET=any_long_random_string_you_make_up
JWT_EXPIRE=7d
GROQ_API_KEY=gsk_paste_your_groq_key_here
FRONTEND_URL=http://localhost:3000
```

---

### 4. Configure the frontend

```bash
cd ../frontend
cp .env.example .env
```

The default `frontend/.env` already works for local development:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

---

### 5. Run the app

From the **root** `finai/` folder:

```bash
npm run dev
```

This starts both servers at once:
- 🌐 Frontend → **http://localhost:3000**
- 🔌 Backend API → **http://localhost:5000/api**

---

### 6. (Optional) Load demo data

```bash
npm run seed
```

This creates a demo account with sample expenses, goals, and insights:
- **Email:** `demo@finai.app`
- **Password:** `demo123`

---

## 📁 Project Structure

```
finai/
├── backend/
│   ├── models/
│   │   ├── User.js          # User with health score & settings
│   │   ├── Expense.js       # Expenses with behavioral tags
│   │   ├── Goal.js          # Savings goals
│   │   └── Insight.js       # AI behavioral insights
│   ├── routes/
│   │   ├── auth.js          # Signup, login, profile
│   │   ├── expenses.js      # CRUD + stats
│   │   ├── goals.js         # Goals + AI tips
│   │   ├── assistant.js     # AI chat + product alternatives
│   │   ├── insights.js      # Behavioral analysis
│   │   ├── dashboard.js     # Dashboard aggregation
│   │   └── sms.js           # SMS transaction parser
│   ├── middleware/
│   │   └── auth.js          # JWT protect middleware
│   ├── utils/
│   │   └── ai.js            # Groq AI helper (chat + chatJSON)
│   ├── seed.js              # Demo data script
│   ├── server.js            # Express app entry point
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── pages/
│   │   │   ├── LoginPage.js / SignupPage.js
│   │   │   ├── DashboardPage.js
│   │   │   ├── ExpensesPage.js
│   │   │   ├── GoalsPage.js
│   │   │   ├── AssistantPage.js
│   │   │   ├── InsightsPage.js
│   │   │   └── ProfilePage.js
│   │   ├── components/
│   │   │   └── dashboard/
│   │   │       ├── Sidebar.js
│   │   │       └── MonthlyChart.js
│   │   ├── utils/
│   │   │   ├── api.js       # Axios instance
│   │   │   └── helpers.js   # formatCurrency, categories
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css        # Full design system
│   └── .env.example
│
├── package.json             # Root scripts (runs both servers)
└── README.md
```

---

## 📡 API Endpoints

### Auth
```
POST   /api/auth/signup       Create account
POST   /api/auth/login        Login → JWT token
GET    /api/auth/me           Get logged-in user
PUT    /api/auth/profile      Update profile & settings
```

### Expenses
```
GET    /api/expenses                      List (filter by month, category, type)
POST   /api/expenses                      Add expense / saving / income
PUT    /api/expenses/:id                  Edit entry
DELETE /api/expenses/:id                  Delete entry
GET    /api/expenses/stats/monthly        Bar chart data by year
GET    /api/expenses/stats/categories     Donut chart data by month
```

### Goals
```
GET    /api/goals                         List all goals
POST   /api/goals                         Create goal + AI tip
PUT    /api/goals/:id                     Update goal
POST   /api/goals/:id/contribute          Add money to goal
DELETE /api/goals/:id                     Delete goal
```

### AI
```
POST   /api/assistant/chat                Chat with AI assistant
POST   /api/assistant/product-alternatives  Find cheaper alternatives
POST   /api/insights/generate             Generate behavioral insights
GET    /api/insights                      Get saved insights
POST   /api/sms/parse                     Parse single SMS
POST   /api/sms/parse-bulk               Parse up to 20 SMS messages
```

### Dashboard
```
GET    /api/dashboard                     All dashboard data in one request
```

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | ✅ | FREE key from console.groq.com |
| `JWT_SECRET` | ✅ | Any long random string |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `PORT` | ❌ | Backend port (default: 5000) |
| `FRONTEND_URL` | ❌ | CORS origin (default: http://localhost:3000) |

---

## 🌐 Deploying for Free

### Backend → Render.com
1. Push your code to GitHub
2. Go to **render.com** → New Web Service
3. Connect your repo, set root to `backend/`
4. Build: `npm install` | Start: `node server.js`
5. Add environment variables in the Render dashboard
6. Use **MongoDB Atlas free tier** for the database

### Frontend → Vercel / Netlify
1. Go to **vercel.com** → Import project
2. Set root to `frontend/`
3. Build: `npm run build` | Output: `build/`
4. Add `REACT_APP_API_URL` pointing to your Render backend URL

---

## 🎨 Design System

Pure CSS variables — no framework needed:
```css
--accent-primary: #7c6eff   /* purple */
--green:          #00e5a0
--red:            #ff5a7e
--font-main:      'Space Grotesk'
--font-mono:      'DM Mono'
```

Dark mode is default. Toggle to light in Settings page.

---

## 🔒 Security

- Passwords hashed with **bcrypt** (12 rounds)
- JWT tokens expire in **7 days**
- **Rate limiting**: 100 req/15min globally, 10 req/min on AI routes
- **Helmet.js** security headers on all responses
- Input validation with **express-validator**

---

*Built with ❤️ for students who are tired of being broke without knowing why.*
