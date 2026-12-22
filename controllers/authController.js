const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured on the server');
  }
  return jwt.sign({ id: String(id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// Finds a user by email. Existing accounts may have been stored with mixed
// casing before emails were normalized, so fall back to a case-insensitive
// exact match to keep those accounts able to log in.
const findUserByEmail = async (email, { withPassword = false } = {}) => {
  const query = User.findOne({ email });
  if (withPassword) query.select('+password');
  let user = await query;
  if (!user) {
    const fallback = User.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, 'i') });
    if (withPassword) fallback.select('+password');
    user = await fallback;
  }
  return user;
};

exports.register = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (name.length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (password.length > 128) {
      return res.status(400).json({ message: 'Password is too long' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    const token = generateToken(user._id);
    return res.status(201).json({ token, user });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: Object.values(error.errors)[0]?.message || 'Invalid input' });
    }
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Could not create account. Please try again.' });
  }
};

exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const user = await findUserByEmail(email, { withPassword: true });

    // Use a single generic message for unknown email / wrong password so the
    // endpoint does not reveal which emails are registered.
    if (!user || !user.password) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);
    const safeUser = user.toJSON();
    delete safeUser.password;

    return res.json({ token, user: safeUser });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Could not sign in right now. Please try again.' });
  }
};

exports.getMe = async (req, res) => {
  return res.json({ user: req.user });
};

// JWT auth is stateless; logout is completed client-side by discarding the
// token. This endpoint exists so clients get a consistent response.
exports.logout = async (req, res) => {
  return res.json({ message: 'Logged out successfully' });
};
