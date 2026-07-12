const Conversation = require('../models/conversation.model');
const Note = require('../models/note.model');
const { generateChatReply } = require('../services/openai.service');

/**
 * @desc    Send user message and receive AI tutor contextual note-based reply
 * @route   POST /api/chat
 * @access  Private
 */
const sendMessage = async (req, res) => {
  try {
    const { message, noteId } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a non-empty user message.'
      });
    }

    let noteContent = undefined;
    let noteTitle = undefined;

    // Automatically scan all user's uploaded notes in MongoDB to find relevant study context
    const notes = await Note.find({ user: req.user._id });
    if (notes && notes.length > 0) {
      const q = message.toLowerCase();
      let matchedNote = null;
      
      for (const note of notes) {
        const titleLower = note.title.toLowerCase();
        const contentLower = note.content.toLowerCase();
        
        if (q.includes('nucleus') || q.includes('mitochondria') || q.includes('membrane') || q.includes('cell') || q.includes('organelle') || q.includes('ribosome')) {
          if (contentLower.includes('nucleus') || contentLower.includes('mitochondria') || titleLower.includes('cell') || titleLower.includes('biology')) {
            matchedNote = note;
            break;
          }
        }
        if (q.includes('and gate') || q.includes('logic gate') || q.includes('boolean') || q.includes('truth table')) {
          if (contentLower.includes('gate') || contentLower.includes('boolean') || titleLower.includes('logic') || titleLower.includes('electronics')) {
            matchedNote = note;
            break;
          }
        }
        if (q.includes('ph') || q.includes('acid') || q.includes('base') || q.includes('proton') || q.includes('neutral')) {
          if (contentLower.includes('ph') || contentLower.includes('acid') || titleLower.includes('acid') || titleLower.includes('chemistry')) {
            matchedNote = note;
            break;
          }
        }
        if (q.includes('lorentz') || q.includes('magnetic') || q.includes('electromagnetism') || q.includes('field')) {
          if (contentLower.includes('lorentz') || contentLower.includes('magnetic') || titleLower.includes('electromagnetism') || titleLower.includes('physics')) {
            matchedNote = note;
            break;
          }
        }
      }
      
      if (!matchedNote) {
        const words = q.split(/\s+/).filter(w => w.length > 3);
        for (const note of notes) {
          const contentLower = note.content.toLowerCase();
          if (words.some(word => contentLower.includes(word))) {
            matchedNote = note;
            break;
          }
        }
      }
      
      if (matchedNote) {
        noteContent = matchedNote.content;
        noteTitle = matchedNote.title;
      }
    }

    // Find or create user conversation history
    let conversation = await Conversation.findOne({ user: req.user._id });
    if (!conversation) {
      conversation = new Conversation({ user: req.user._id, messages: [] });
    }

    // Push user message
    conversation.messages.push({
      sender: 'user',
      text: message,
      timestamp: Date.now()
    });

    // Generate response using OpenAI completions (passing full messages array history & retrieved user notes)
    const aiResponseText = await generateChatReply(conversation.messages, notes);

    // Push AI response
    conversation.messages.push({
      sender: 'ai',
      text: aiResponseText,
      timestamp: Date.now()
    });

    await conversation.save();

    return res.status(200).json({
      success: true,
      message: 'Message sent and response generated successfully.',
      data: {
        userMessage: message,
        aiResponse: aiResponseText,
        conversationId: conversation._id
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to process message: ${error.message}`
    });
  }
};

/**
 * @desc    Fetch message timeline history for the authenticated student
 * @route   GET /api/chat
 * @access  Private
 */
const getChatHistory = async (req, res) => {
  try {
    let conversation = await Conversation.findOne({ user: req.user._id });
    if (!conversation) {
      conversation = await Conversation.create({ user: req.user._id, messages: [] });
    }

    return res.status(200).json({
      success: true,
      count: conversation.messages.length,
      data: conversation.messages
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to retrieve chat history: ${error.message}`
    });
  }
};

/**
 * @desc    Wipe chat conversation history timeline
 * @route   DELETE /api/chat
 * @access  Private
 */
const clearChatHistory = async (req, res) => {
  try {
    const conversation = await Conversation.findOneAndUpdate(
      { user: req.user._id },
      { messages: [] },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Chat history cleared successfully.',
      data: conversation ? conversation.messages : []
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to clear chat history: ${error.message}`
    });
  }
};

module.exports = {
  sendMessage,
  getChatHistory,
  clearChatHistory
};
