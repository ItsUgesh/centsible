// Browsers only clear a cookie when these match the options it was set with
const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
}

module.exports = { authCookieOptions }
