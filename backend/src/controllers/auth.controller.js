const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Token signing utility
const signToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'super_secret_eduvision_passphrase_jwt_signature_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * @desc    Register a new user (student)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const { name, email, password, accessibilitySettings } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A student account is already registered with this email address.'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      accessibilitySettings
    });

    // Create token
    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessibilitySettings: user.accessibilitySettings
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Registration failed: ${error.message}`
    });
  }
};

/**
 * @desc    Log in student user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate request inputs
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password parameters.'
      });
    }

    // Check if user exists and fetch hashed password
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Authentication failed. Invalid email address or password.'
      });
    }

    // Create token
    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessibilitySettings: user.accessibilitySettings
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Login failed: ${error.message}`
    });
  }
};

/**
 * @desc    Get current user profile preferences
 * @route   GET /api/auth/profile
 * @access  Private
 */
const getProfile = async (req, res) => {
  try {
    // req.user has already been set by auth middleware
    return res.status(200).json({
      success: true,
      data: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        accessibilitySettings: req.user.accessibilitySettings
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to retrieve profile: ${error.message}`
    });
  }
};

/**
 * @desc    Update user accessibility preferences settings
 * @route   PATCH /api/auth/settings
 * @access  Private
 */
const updateSettings = async (req, res) => {
  try {
    const { voiceMode, largeText, highContrast, ttsSpeed } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.'
      });
    }

    // Merge settings properties
    if (voiceMode !== undefined) user.accessibilitySettings.voiceMode = voiceMode;
    if (largeText !== undefined) user.accessibilitySettings.largeText = largeText;
    if (highContrast !== undefined) user.accessibilitySettings.highContrast = highContrast;
    if (ttsSpeed !== undefined) user.accessibilitySettings.ttsSpeed = ttsSpeed;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Accessibility settings saved successfully.',
      data: {
        id: user._id,
        name: user.name,
        accessibilitySettings: user.accessibilitySettings
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to update settings: ${error.message}`
    });
  }
};

/**
 * @desc    Request password reset token (forgot password)
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email address.'
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'A student account with this email address could not be found.'
      });
    }

    // Generate token and save to database
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // Return the token in the API response for this prototype
    return res.status(200).json({
      success: true,
      message: 'Password reset token generated successfully. (Simulated email sent)',
      resetToken,
      resetUrl: `http://localhost:5000/api/auth/reset-password/${resetToken}`
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Password reset request failed: ${error.message}`
    });
  }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a new password.'
      });
    }

    // Hash token from URL params to compare with MongoDB value
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    // Find user with matching token and valid expiry
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'The password reset token is invalid or has expired.'
      });
    }

    // Save new password and clear token fields
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Sign new login token directly
    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully.',
      token
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Password reset operation failed: ${error.message}`
    });
  }
};

/**
 * @desc    Update user profile details (name, email)
 * @route   PATCH /api/auth/update-profile
 * @access  Private
 */
const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.'
      });
    }

    if (name) user.name = name;
    
    if (email) {
      // Check if email is already taken
      const emailTaken = await User.findOne({ email, _id: { $ne: user._id } });
      if (emailTaken) {
        return res.status(400).json({
          success: false,
          message: 'This email address is already in use by another student.'
        });
      }
      user.email = email;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile details updated successfully.',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Profile update failed: ${error.message}`
    });
  }
};

/**
 * @desc    Update password (when logged in)
 * @route   PATCH /api/auth/update-password
 * @access  Private
 */
const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current password and new password parameters.'
      });
    }

    // Fetch user password hash
    const user = await User.findById(req.user._id).select('+password');
    
    // Verify current password is correct
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password profile. Operation unauthorized.'
      });
    }

    // Set new password
    user.password = newPassword;
    await user.save();

    // Sign new JWT token
    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
      token
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Password update failed: ${error.message}`
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateSettings,
  forgotPassword,
  resetPassword,
  updateProfile,
  updatePassword
};
