const express = require('express')
const router = express.Router()
const {
  register,
  login,
  logout,
  updateProfile,
  updatePassword,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword
} = require('../controllers/authController')
const authGuard = require('../middleware/auth')
const {
  validate,
  registerSchema,
  loginSchema,
  profileSchema,
  passwordSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} = require('../middleware/validate')
const rateLimit = require('express-rate-limit')
const prisma = require('../config/db')
const { authCookieOptions } = require('../config/cookie')
const passport = require('passport')
require('../config/passport')

// Rate limiter — 10 login attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
})

// Rate limiter — 5 forgot password requests per 15 minutes
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many password reset requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
})

// Rate limiter — 10 registration attempts per 15 minutes
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many sign up attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
})

// Rate limiter — 5 verification emails per 15 minutes
const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many verification email requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
})

router.post('/register', registerLimiter, validate(registerSchema), register)
router.post('/login', loginLimiter, validate(loginSchema), login)
router.post('/logout', logout)
router.post('/verify-email', verifyEmail)
router.post('/resend-verification', resendVerificationLimiter, resendVerification)
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword)
router.post('/reset-password', validate(resetPasswordSchema), resetPassword)
router.put('/profile', authGuard, validate(profileSchema), updateProfile)
router.put('/password', authGuard, validate(passwordSchema), updatePassword)

// GET /api/auth/me
router.get('/me', authGuard, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, name: true, email: true, avatarUrl: true, provider: true }
    })
    res.json({ user })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// GET /api/auth/google
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
)

// GET /api/auth/google/callback
router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/login` }),
  (req, res) => {
    const jwt = require('jsonwebtoken')
    const token = jwt.sign(
      { userId: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.cookie('token', token, {
      ...authCookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000
    })

    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard?token=${token}`)
  }
)

module.exports = router