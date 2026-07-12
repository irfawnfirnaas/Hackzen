const express = require('express');
const { register, login, getProfile, updateSettings, forgotPassword, resetPassword, updateProfile, updatePassword } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new student user profile
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Alex Johnson
 *               email:
 *                 type: string
 *                 example: alex@eduvision.org
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       201:
 *         description: Student profile successfully registered
 *       400:
 *         description: Bad request / User already exists
 */
router.post('/register', register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Authenicate student profile and issue bearer token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: alex@eduvision.org
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Authentication successful
 *       401:
 *         description: Invalid email or password credentials
 */
router.post('/login', login);

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Retrieve verified user profile details
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile details loaded successfully
 *       401:
 *         description: Authorization bearer token is missing or invalid
 */
router.get('/profile', protect, getProfile);

/**
 * @swagger
 * /api/auth/settings:
 *   patch:
 *     summary: Save student custom accessibility options preferences
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               voiceMode:
 *                 type: boolean
 *                 example: true
 *               largeText:
 *                 type: boolean
 *                 example: false
 *               highContrast:
 *                 type: boolean
 *                 example: true
 *               ttsSpeed:
 *                 type: number
 *                 example: 1.15
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *       401:
 *         description: Unauthorized
 */
router.patch('/settings', protect, updateSettings);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset token (forgot password)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 example: alex@eduvision.org
 *     responses:
 *       200:
 *         description: Reset token generated successfully
 *       404:
 *         description: Email address not found
 */
router.post('/forgot-password', forgotPassword);

/**
 * @swagger
 * /api/auth/reset-password/{token}:
 *   post:
 *     summary: Reset account password using token
 *     tags: [Auth]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Password reset token retrieved from forgot-password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               password:
 *                 type: string
 *                 example: newpassword123
 *     responses:
 *       200:
 *         description: Password has been successfully reset
 *       400:
 *         description: Token is invalid or has expired
 */
router.post('/reset-password/:token', resetPassword);

/**
 * @swagger
 * /api/auth/update-profile:
 *   patch:
 *     summary: Update student profile details (name, email)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Alex Johnson Edited
 *               email:
 *                 type: string
 *                 example: alexedited@eduvision.org
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       401:
 *         description: Unauthorized
 */
router.patch('/update-profile', protect, updateProfile);

/**
 * @swagger
 * /api/auth/update-password:
 *   patch:
 *     summary: Change active password (when logged in)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 example: password123
 *               newPassword:
 *                 type: string
 *                 example: securenewpass123
 *     responses:
 *       200:
 *         description: Password updated successfully
 *       401:
 *         description: Incorrect current password / unauthorized
 */
router.patch('/update-password', protect, updatePassword);

module.exports = router;
