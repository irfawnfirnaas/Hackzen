const mongoose = require('mongoose');

const hotspotSchema = new mongoose.Schema({
  spotId: {
    type: String,
    required: [true, 'Please provide hotspot identification key']
  },
  indicator: {
    type: String,
    required: [true, 'Indicator label must be provided']
  },
  title: {
    type: String,
    required: [true, 'Please provide hotspot title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a functional description of the component']
  },
  coords: {
    top: String,
    left: String
  }
});

const diagramSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide diagram name'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Please specify category key'],
      enum: ['biology', 'electronics', 'physics', 'chemistry'],
      lowercase: true
    },
    imageUrl: {
      type: String
    },
    description: {
      type: String,
      required: [true, 'Please provide diagram explanation']
    },
    hotspots: [hotspotSchema],
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A diagram must belong to a registered student user']
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Diagram', diagramSchema);
