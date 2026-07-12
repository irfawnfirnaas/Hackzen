const express = require('express');
const { getNotes, getNote, createNote, deleteNote, updateProgress, getProgress } = require('../controllers/note.controller');
const { protect } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router();

// Apply authorization middleware to all routes inside the note router
router.use(protect);

/**
 * @swagger
 * /api/notes:
 *   get:
 *     summary: Retrieve list of scanned study notes belonging to authenticated user
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Category filter keyword (e.g. physics, biology, chemistry)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Full text search string matching title or content
 *     responses:
 *       200:
 *         description: Scanned notes list fetched successfully
 *       401:
 *         description: Unauthorized token
 */
router.get('/', getNotes);

/**
 * @swagger
 * /api/notes/{id}:
 *   get:
 *     summary: Fetch single study note record details
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Note record database ObjectID key
 *     responses:
 *       200:
 *         description: Note details fetched successfully
 *       404:
 *         description: Note details not found / access denied
 */
router.get('/:id', getNote);

/**
 * @swagger
 * /api/notes:
 *   post:
 *     summary: Create/Save study note record (supports OCR file upload)
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - subject
 *               - content
 *               - category
 *             properties:
 *               title:
 *                 type: string
 *                 example: Chapter 3 – Electromagnetism
 *               subject:
 *                 type: string
 *                 example: Physics
 *               content:
 *                 type: string
 *                 example: Lorentz Force details...
 *               category:
 *                 type: string
 *                 example: physics
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - subject
 *               - category
 *               - file
 *             properties:
 *               title:
 *                 type: string
 *                 example: Page Scan Note
 *               subject:
 *                 type: string
 *                 example: Chemistry
 *               category:
 *                 type: string
 *                 example: chemistry
 *               content:
 *                 type: string
 *                 example: (Optional text overrides OCR)
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Scanned note image or PDF file to execute OCR extraction on
 *     responses:
 *       201:
 *         description: Scanned note processed and saved successfully
 *       400:
 *         description: Missing required fields parameters
 */
router.post('/', upload.single('file'), createNote);

/**
 * @swagger
 * /api/notes/{id}:
 *   delete:
 *     summary: Delete/Remove note record from account study library
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Note record database ObjectID key
 *     responses:
 *       200:
 *         description: Note successfully deleted
 *       404:
 *         description: Note not found / access denied
 */
router.delete('/:id', deleteNote);

/**
 * @swagger
 * /api/notes/{id}/progress:
 *   get:
 *     summary: Fetch current TTS word reading index and last read timestamp
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Note record database ObjectID key
 *     responses:
 *       200:
 *         description: Progress details fetched successfully
 *       404:
 *         description: Note not found
 *   patch:
 *     summary: Synchronize active TTS word reading progress index to database
 *     tags: [Notes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Note record database ObjectID key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentWordIndex
 *             properties:
 *               currentWordIndex:
 *                 type: integer
 *                 example: 32
 *     responses:
 *       200:
 *         description: Reading progress synced successfully
 *       404:
 *         description: Note not found
 */
router.get('/:id/progress', getProgress);
router.patch('/:id/progress', updateProgress);

module.exports = router;
