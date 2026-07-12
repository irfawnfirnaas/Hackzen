const express = require('express');
const { sendMessage, getChatHistory, clearChatHistory } = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// Apply auth middleware to protect all chat routes
router.use(protect);

/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: Send message to AI Tutor and receive note-contextual (RAG) replies
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 description: Student question or query text
 *                 example: Explain cell nucleus functions.
 *               noteId:
 *                 type: string
 *                 description: Note database ObjectID to bind context (optional)
 *                 example: 6a53640b6a59373208dc3c3c
 *     responses:
 *       200:
 *         description: Message successfully processed and reply generated
 *       400:
 *         description: Missing query parameter
 *       401:
 *         description: Unauthorized
 */
router.post('/', sendMessage);

/**
 * @swagger
 * /api/chat:
 *   get:
 *     summary: Fetch chat message history for current user
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Complete message timeline fetched successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', getChatHistory);

/**
 * @swagger
 * /api/chat:
 *   delete:
 *     summary: Clear and reset chat message timeline history
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Conversation history wiped successfully
 *       401:
 *         description: Unauthorized
 */
router.delete('/', clearChatHistory);

module.exports = router;
