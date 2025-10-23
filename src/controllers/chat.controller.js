const { createChannel, listChannels, createMessage, listMessages, addReaction, joinChannel, leaveChannel, listMembers, listThread, searchMessages } = require('../services/chat.service');
const { setStatus, listAll } = require('../services/presence.service');
const catchAsync = require('../utils/catchAsync');
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

exports.createChannel = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { name, description, isPrivate, memberIds, space } = req.body || {};
  if (!name) return res.status(400).json({ message: 'name is required' });
  const channel = createChannel({ name, description, isPrivate, memberIds, space });
  res.status(201).json(channel);
});

exports.listChannels = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { space } = req.query;
  const items = listChannels({ space });
  res.json({ items });
});

exports.postMessage = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const { senderId, content, mentions = [], attachments = [], threadParentId } = req.body || {};
  if (!senderId) return res.status(400).json({ message: 'senderId is required' });
  const msg = createMessage({ channelId, senderId, content, mentions, attachments, threadParentId });
  res.status(201).json(msg);
});

exports.getMessages = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const { search, page = 1, limit = 50 } = req.query;
  const result = listMessages({ channelId, search, page: Number(page), limit: Number(limit) });
  res.json(result);
});

exports.reactMessage = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId, messageId } = req.params;
  const { emoji, userId } = req.body;
  if (!emoji || !userId) return res.status(400).json({ message: 'emoji and userId are required' });
  const msg = addReaction({ channelId, messageId, emoji, userId });
  res.json(msg);
});

exports.updatePresence = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { userId, status } = req.body || {};
  if (!userId) return res.status(400).json({ message: 'userId is required' });
  const p = setStatus(userId, status || 'online');
  res.json({ userId, ...p });
});

exports.listPresence = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  res.json({ items: listAll() });
});

exports.joinChannel = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ message: 'userId is required' });
  const ch = joinChannel({ channelId, userId });
  res.json(ch);
});

exports.leaveChannel = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ message: 'userId is required' });
  const ch = leaveChannel({ channelId, userId });
  res.json(ch);
});

exports.listMembers = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const items = listMembers({ channelId });
  res.json({ items });
});

exports.listThread = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId, parentId } = req.params;
  const { page = 1, limit = 50 } = req.query;
  const result = listThread({ channelId, threadParentId: parentId, page: Number(page), limit: Number(limit) });
  res.json(result);
});

exports.search = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { q, channelId, page = 1, limit = 50 } = req.query;
  const result = searchMessages({ query: q, channelId, page: Number(page), limit: Number(limit) });
  res.json(result);
});

exports.postAttachments = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ApiError(400, 'Validation failed');
  const { channelId } = req.params;
  const { senderId, content = '' } = req.body || {};
  if (!senderId) return res.status(400).json({ message: 'senderId is required' });
  const files = Array.isArray(req.files) ? req.files : [];
  const attachments = files.map(f => ({
    url: `/static/uploads/${f.filename}`,
    type: (f.mimetype || '').split('/')[0],
    filename: f.originalname,
    size: f.size,
  }));
  const msg = createMessage({ channelId, senderId, content, attachments });
  res.status(201).json(msg);
});