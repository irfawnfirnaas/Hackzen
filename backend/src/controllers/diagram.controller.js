const Diagram = require('../models/diagram.model');
const { analyzeDiagramImage } = require('../services/diagram.service');

/**
 * @desc    Upload diagram and analyze hotspots
 * @route   POST /api/diagrams
 * @access  Private
 */
const analyzeDiagram = async (req, res) => {
  try {
    let { title, category } = req.body;
    let imageUrl = undefined;

    if (!title || !category) {
      return res.status(400).json({
        success: false,
        message: 'Missing diagram title or category.'
      });
    }

    const catNormalized = category.toLowerCase();
    const allowedCategories = ['biology', 'electronics', 'physics', 'chemistry'];
    if (!allowedCategories.includes(catNormalized)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${allowedCategories.join(', ')}`
      });
    }

    // Set fallback image URL or uploaded file URL
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    } else {
      imageUrl = `/uploads/default-diagram.png`; // Fallback placeholder
    }

    // Run dynamic analysis mapping
    const originalName = req.file ? req.file.originalname : title;
    const { description, hotspots } = await analyzeDiagramImage(originalName, catNormalized);

    const diagram = await Diagram.create({
      title,
      category: catNormalized,
      imageUrl,
      description,
      hotspots,
      user: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: 'Diagram analyzed and stored successfully.',
      data: diagram
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to analyze diagram: ${error.message}`
    });
  }
};

/**
 * @desc    Get all analyzed diagrams for the current user
 * @route   GET /api/diagrams
 * @access  Private
 */
const getDiagrams = async (req, res) => {
  try {
    const diagrams = await Diagram.find({ user: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: diagrams.length,
      data: diagrams
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to fetch diagrams: ${error.message}`
    });
  }
};

/**
 * @desc    Get details of a single analyzed diagram
 * @route   GET /api/diagrams/:id
 * @access  Private
 */
const getDiagram = async (req, res) => {
  try {
    const diagram = await Diagram.findOne({ _id: req.params.id, user: req.user._id });

    if (!diagram) {
      return res.status(404).json({
        success: false,
        message: 'Diagram record not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      data: diagram
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to retrieve diagram: ${error.message}`
    });
  }
};

module.exports = {
  analyzeDiagram,
  getDiagrams,
  getDiagram
};
