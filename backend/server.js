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

// Liveness check: pinged every 10 min to keep the Render instance awake.
// It doesn't touch the database, so a Supabase problem can't make this ping fail.
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: '✅ Centsible API is running' })
})

// Database check: pinged a few times a day so Supabase sees real queries.
// It returns 503 when the query fails, so the cron service reports the outage.
app.get('/health/db', async (req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    await prisma.user.findFirst({ select: { id: true } })
    res.json({ status: 'ok', database: 'up' })
  } catch (err) {
    console.error('Database health check failed:', err.message)
    res.status(503).json({ status: 'error', database: 'down' })
  }
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})