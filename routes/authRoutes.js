const express = require('express');
const { register, login, getMe, logout } = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');
const createRateLimiter = require('../middleware/rateLimit');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many login attempts. Please wait a few minutes and try again.',
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
