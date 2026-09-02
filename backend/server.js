require('dotenv').config()
const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const passport = require('passport')
const prisma = require('./src/config/db')
const categoryRoutes = require('./src/routes/categories')
const transactionRoutes = require('./src/routes/transactions')
const dashboardRoutes = require('./src/routes/dashboard')

const authRoutes = require('./src/routes/auth')

const app = express()
const PORT = process.env.PORT || 3000

// Trust proxy for secure cross-site cookies behind reverse proxies (Render)
app.set('trust proxy', 1)

// Middleware
app.use(express.json())
app.use(cookieParser())
app.use(cors({
  origin: [
    'http://localhost:5173',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}))
app.use(passport.initialize())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/dashboard', dashboardRoutes)

// Health check — queries DB on each ping to keep both Render and Supabase active 24/7
app.get('/', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ok', message: '✅ Centsible API and Database are active' })
  } catch (err) {
    res.json({ status: 'ok', message: '✅ Centsible API is running' })
  }
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})