const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'blogsphere_super_secret_jwt_key_2026_secure';

// Verify JWT token (Required)
const verifyToken = (req, res, next) => {
  const authHeader = req.header('Authorization') || req.header('x-auth-token');
  if (!authHeader) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    return res.status(401).json({ error: 'Access denied. Token missing from header.' });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// Optional auth token verification (Doesn't fail if token absent)
const optionalAuth = (req, res, next) => {
  const authHeader = req.header('Authorization') || req.header('x-auth-token');
  if (!authHeader) {
    return next();
  }

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) return next();

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
  } catch (err) {
    // Ignore invalid token on optional routes
  }
  next();
};

// Verify User Roles (e.g., 'Author', 'Admin')
const verifyRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access forbidden: Insufficient permissions.' });
    }
    next();
  };
};

module.exports = { verifyToken, optionalAuth, verifyRole };
