const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the `Authorization: Bearer <token>` header and attaches the
 * authenticated user (without password) to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (!token || scheme.toLowerCase() !== 'bearer') {
      return res.status(401).json({ message: 'Not authorized, please log in', code: 'NO_TOKEN' });
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured on the server');
      return res.status(500).json({ message: 'Server authentication is not configured', code: 'SERVER_CONFIG' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Session expired, please log in again', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ message: 'Invalid session, please log in again', code: 'TOKEN_INVALID' });
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists', code: 'USER_NOT_FOUND' });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ message: 'Not authorized', code: 'AUTH_ERROR' });
  }
};

module.exports = protect;
