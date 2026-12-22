const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const safeEqual = (a = '', b = '') => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

// admin authentication middleware
const authAdmin = async (req, res, next) => {
  try {
    const token = req.headers.atoken || (req.headers.authorization || '').split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not Authorized, Login Again' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.isAdmin || !safeEqual(decoded.email, process.env.ADMIN_EMAIL || '')) {
      return res.status(403).json({ success: false, message: 'Not Authorized, Login Again' });
    }

    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not Authorized, Login Again' });
  }
};

module.exports = authAdmin;
