const express = require('express');
const { analyzeDiagram, getDiagrams, getDiagram } = require('../controllers/diagram.controller');
const { protect } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router();

// Apply auth middleware to protect all diagram routes
router.use(protect);

/**
 * @swagger
 * /api/diagrams:
 *   post:
 *     summary: Upload and analyze a visual diagram to generate structured hotspots
 *     tags: [Diagrams]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - category
 *               - file
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title of the diagram (e.g. Animal Cell Structure)
 *                 example: Cell Structure Diagram
 *               category:
 *                 type: string
 *                 description: Diagram category key (biology, electronics, physics, chemistry)
 *                 example: biology
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Image file to analyze
 *     responses:
 *       201:
 *         description: Diagram successfully analyzed and hotspots structured in database
 *       400:
 *         description: Missing fields or invalid file format
 *       401:
 *         description: Unauthorized
 */
router.post('/', upload.single('file'), analyzeDiagram);

/**
 * @swagger
 * /api/diagrams:
 *   get:
 *     summary: Fetch all diagram analyses belonging to the current user
 *     tags: [Diagrams]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of analyzed diagrams successfully retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/', getDiagrams);

/**
 * @swagger
 * /api/diagrams/{id}:
 *   get:
 *     summary: Fetch detailed structural data of a single analyzed diagram
 *     tags: [Diagrams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Diagram database ObjectID
 *     responses:
 *       200:
 *         description: Diagram details fetched successfully
 *       404:
 *         description: Diagram not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', getDiagram);

module.exports = router;
