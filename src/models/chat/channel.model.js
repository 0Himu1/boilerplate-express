const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    isPrivate: { type: Boolean, default: false },
    memberIds: { type: [String], default: [] }, // integrate with auth later
    space: { type: String, default: 'default' },
  },
  { timestamps: true }
);

channelSchema.index({ name: 1, space: 1 }, { unique: true });

module.exports = mongoose.model('ChatChannel', channelSchema);
