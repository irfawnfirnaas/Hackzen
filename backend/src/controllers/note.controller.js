const Note = require('../models/note.model');
const { performOCR } = require('../services/ocr.service');

/**
 * @desc    Get all scanned notes for current logged in user
 * @route   GET /api/notes
 * @access  Private
 */
const getNotes = async (req, res) => {
  try {
    const query = { user: req.user._id };
    
    // Category filtering
    if (req.query.category && req.query.category !== 'all') {
      query.category = req.query.category.toLowerCase();
    }

    // Search query filtering
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    const notes = await Note.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notes.length,
      data: notes
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to retrieve notes: ${error.message}`
    });
  }
};

/**
 * @desc    Get a single note by ID
 * @route   GET /api/notes/:id
 * @access  Private
 */
const getNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study note not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      data: note
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to retrieve note: ${error.message}`
    });
  }
};

/**
 * @desc    Create a new study note (supports scanner upload & OCR)
 * @route   POST /api/notes
 * @access  Private
 */
const createNote = async (req, res) => {
  try {
    let { title, subject, content, category } = req.body;
    let fileUrl = undefined;

    // Check if file uploaded via multer
    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
      
      // Execute OCR text extraction
      try {
        const ocrText = await performOCR(req.file.path);
        content = content || ocrText;
      } catch (ocrErr) {
        console.error('OCR Processing error:', ocrErr.message);
        content = content || `[OCR processing error: ${ocrErr.message}]`;
      }
    }

    if (!title || !subject || !content || !category) {
      return res.status(400).json({
        success: false,
        message: 'Missing required note parameters: title, subject, content, and category.'
      });
    }

    // Create note bound to current user
    const note = await Note.create({
      title,
      subject,
      content,
      category,
      fileUrl,
      user: req.user._id
    });

    // Run OpenAI attached file analysis overview summary
    const { analyzeAttachedFile } = require('../services/openai.service');
    let aiAnalysis = undefined;
    try {
      aiAnalysis = await analyzeAttachedFile(title, content);
    } catch (analysisErr) {
      console.warn('AI attachment analysis failed:', analysisErr.message);
    }

    return res.status(201).json({
      success: true,
      message: req.file ? 'Note uploaded and OCR processed successfully.' : 'Note created successfully.',
      data: note,
      aiAnalysis
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to save note: ${error.message}`
    });
  }
};

/**
 * @desc    Delete a study note
 * @route   DELETE /api/notes/:id
 * @access  Private
 */
const deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study note not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Study note deleted successfully.',
      data: {}
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to delete note: ${error.message}`
    });
  }
};

/**
 * @desc    Update TTS reading progress for a study note
 * @route   PATCH /api/notes/:id/progress
 * @access  Private
 */
const updateProgress = async (req, res) => {
  try {
    const { currentWordIndex } = req.body;

    if (currentWordIndex === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid currentWordIndex value.'
      });
    }

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { 
        currentWordIndex,
        lastReadAt: Date.now()
      },
      { new: true }
    );

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study note not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'TTS progress synchronized successfully.',
      data: {
        id: note._id,
        currentWordIndex: note.currentWordIndex,
        lastReadAt: note.lastReadAt
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to update progress: ${error.message}`
    });
  }
};

/**
 * @desc    Get TTS reading progress for a study note
 * @route   GET /api/notes/:id/progress
 * @access  Private
 */
const getProgress = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study note not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: note._id,
        currentWordIndex: note.currentWordIndex || 0,
        lastReadAt: note.lastReadAt || null
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to fetch progress: ${error.message}`
    });
  }
};

module.exports = {
  getNotes,
  getNote,
  createNote,
  deleteNote,
  updateProgress,
  getProgress
};
