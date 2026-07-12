const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a note title'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters']
    },
    subject: {
      type: String,
      required: [true, 'Please provide the academic subject'],
      trim: true
    },
    content: {
      type: String,
      required: [true, 'Please provide the digitized note content']
    },
    category: {
      type: String,
      required: [true, 'Please specify a category filter key'],
      lowercase: true
    },
    status: {
      type: String,
      enum: ['Processing', 'Completed', 'Failed'],
      default: 'Completed'
    },
    fileUrl: {
      type: String
    },
    currentWordIndex: {
      type: Number,
      default: 0
    },
    lastReadAt: {
      type: Date
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A note must belong to a registered student user']
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast searching on titles & subject categories per user
noteSchema.index({ user: 1, category: 1 });
noteSchema.index({ title: 'text', content: 'text' });

module.exports = mongoose.model('Note', noteSchema);
