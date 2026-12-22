const Post = require('../models/Post');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const safeEqual = (a = '', b = '') => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

// API for admin login
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) {
      return res.status(503).json({ success: false, message: 'Admin login is not configured' });
    }

    if (safeEqual(email, process.env.ADMIN_EMAIL) && safeEqual(password, process.env.ADMIN_PASSWORD)) {
      const token = jwt.sign({ email, isAdmin: true }, process.env.JWT_SECRET, { expiresIn: '1d' });
      return res.json({ success: true, token });
    }

    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  } catch (error) {
    console.error('loginAdmin error:', error);
    return res.status(500).json({ success: false, message: 'Could not sign in' });
  }
};

// API to get all users list for admin panel
const allUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    return res.json({ success: true, users });
  } catch (error) {
    console.error('allUsers error:', error);
    return res.status(500).json({ success: false, message: 'Could not load users' });
  }
};

// API to get all posts for admin panel
const allPosts = async (req, res) => {
  try {
    const posts = await Post.find({}).populate('user', 'name email').sort({ createdAt: -1 });
    return res.json({ success: true, posts });
  } catch (error) {
    console.error('allPosts error:', error);
    return res.status(500).json({ success: false, message: 'Could not load posts' });
  }
};

module.exports = { loginAdmin, allUsers, allPosts };
