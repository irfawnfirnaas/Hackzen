const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

const protect = async (req, res, next) => {
  let token;

  // 1. Read token from Authorization Header: Bearer <token>
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 2. Return auth error if token doesn't exist
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access Denied. Authorization token is required.'
    });
  }

  try {
    // 3. Verify JWT signature using secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_eduvision_passphrase_jwt_signature_2026');

    // 4. Inject matching user instance reference into request object
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Access Denied. User account associated with this token could not be found.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Access Denied. The authorization token is invalid or expired.'
    });
  }
};

module.exports = { protect };
