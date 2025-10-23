const mongoose = require('mongoose');

const reactionSchema = new mongoose.Schema(
  {
    emoji: { type: String, required: true },
    userIds: { type: [String], default: [] },
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    type: { type: String, default: 'file' },
    filename: { type: String },
    size: { type: Number },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatChannel', required: true },
    threadParentId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatMessage' },
    senderId: { type: String, required: true },
    content: { type: String, default: '' },
    mentions: { type: [String], default: [] },
    reactions: { type: [reactionSchema], default: [] },
    attachments: { type: [attachmentSchema], default: [] },
  },
  { timestamps: true }
);

messageSchema.index({ content: 'text' });

module.exports = mongoose.model('ChatMessage', messageSchema);
