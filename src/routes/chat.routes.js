/**
 * @openapi
 * tags:
 *   - name: Chat
 *     description: Chat channels, messages, presence, and attachments
 *
 * paths:
 *   /chat/channels:
 *     get:
 *       summary: List channels
 *       tags: [Chat]
 *       responses:
 *         '200':
 *           description: Channels returned
 *     post:
 *       summary: Create channel
 *       tags: [Chat]
 *       requestBody:
 *         required: true
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 name: { type: string }
 *                 topic: { type: string }
 *       responses:
 *         '201': { description: Channel created }
 *
 *   /chat/channels/{channelId}/messages:
 *     get:
 *       summary: List messages in a channel
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Messages returned }
 *     post:
 *       summary: Post a message to a channel
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       requestBody:
 *         required: true
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 text: { type: string }
 *       responses:
 *         '201': { description: Message created }
 *
 *   /chat/channels/{channelId}/messages/{messageId}/reactions:
 *     post:
 *       summary: React to a message
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *         - in: path
 *           name: messageId
 *           required: true
 *           schema: { type: string }
 *       requestBody:
 *         required: true
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 emoji: { type: string }
 *       responses:
 *         '200': { description: Reaction recorded }
 *
 *   /chat/channels/{channelId}/join:
 *     post:
 *       summary: Join a channel
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Joined channel }
 *
 *   /chat/channels/{channelId}/leave:
 *     post:
 *       summary: Leave a channel
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Left channel }
 *
 *   /chat/channels/{channelId}/members:
 *     get:
 *       summary: List channel members
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Members returned }
 *
 *   /chat/channels/{channelId}/threads/{parentId}:
 *     get:
 *       summary: List thread messages
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *         - in: path
 *           name: parentId
 *           required: true
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Thread messages returned }
 *
 *   /chat/search:
 *     get:
 *       summary: Search messages and channels
 *       tags: [Chat]
 *       parameters:
 *         - in: query
 *           name: q
 *           schema: { type: string }
 *       responses:
 *         '200': { description: Search results }
 *
 *   /chat/channels/{channelId}/attachments:
 *     post:
 *       summary: Upload attachments to a channel
 *       tags: [Chat]
 *       parameters:
 *         - in: path
 *           name: channelId
 *           required: true
 *           schema: { type: string }
 *       requestBody:
 *         required: true
 *         content:
 *           multipart/form-data:
 *             schema:
 *               type: object
 *               properties:
 *                 files:
 *                   type: array
 *                   items:
 *                     type: string
 *                     format: binary
 *       responses:
 *         '201': { description: Attachments uploaded }
 *
 *   /chat/presence:
 *     get:
 *       summary: List presence
 *       tags: [Chat]
 *       responses:
 *         '200': { description: Presence returned }
 *     post:
 *       summary: Update presence
 *       tags: [Chat]
 *       requestBody:
 *         required: true
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 userId: { type: string }
 *                 status: { type: string, enum: ['online','offline','away'] }
 *       responses:
 *         '200': { description: Presence updated }
 */

const express = require('express');
const chatController = require('../controllers/chat.controller');
const chatValidator = require('../controllers/validators/chat.validator');
const { multiUpload } = require('../config/multerconfig');

const router = express.Router();

// Channels
router.post(
	'/channels',
	chatValidator.createChannel,
	chatController.createChannel
);
router.get(
	'/channels',
	chatValidator.listChannels,
	chatController.listChannels
);

// Messages
router.post(
	'/channels/:channelId/messages',
	chatValidator.postMessage,
	chatController.postMessage
);
router.get(
	'/channels/:channelId/messages',
	chatValidator.getMessages,
	chatController.getMessages
);
router.post(
	'/channels/:channelId/messages/:messageId/reactions',
	chatValidator.reactMessage,
	chatController.reactMessage
);
router.post(
	'/channels/:channelId/join',
	chatValidator.joinChannel,
	chatController.joinChannel
);
router.post(
	'/channels/:channelId/leave',
	chatValidator.leaveChannel,
	chatController.leaveChannel
);
router.get(
	'/channels/:channelId/members',
	chatValidator.listMembers,
	chatController.listMembers
);
router.get(
	'/channels/:channelId/threads/:parentId',
	chatValidator.listThread,
	chatController.listThread
);
router.get('/search', chatValidator.search, chatController.search);
router.post(
	'/channels/:channelId/attachments',
	multiUpload('files', 5),
	chatValidator.postAttachments,
	chatController.postAttachments
);

// Presence
router.post(
	'/presence',
	chatValidator.updatePresence,
	chatController.updatePresence
);
router.get(
	'/presence',
	chatValidator.listPresence,
	chatController.listPresence
);

module.exports = router;
