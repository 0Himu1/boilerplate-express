/**
 * File: chat.validator.js
 * Description: Validation rules for Chat routes using express-validator.
 * Usage: router.post('/channels', chatValidator.createChannel, chatController.createChannel)
 */
const { body, param, query } = require('express-validator');

const chatValidator = {
	createChannel: [
		body('name').isString().trim().notEmpty().withMessage('name is required'),
		body('description').optional().isString(),
		body('isPrivate').optional().isBoolean(),
		body('memberIds').optional().isArray(),
		body('space').optional().isString(),
	],

	listChannels: [query('space').optional().isString()],

	postMessage: [
		param('channelId').isString().trim().notEmpty(),
		body('senderId')
			.isString()
			.trim()
			.notEmpty()
			.withMessage('senderId is required'),
		body('content').optional().isString(),
		body('mentions').optional().isArray(),
		body('attachments').optional().isArray(),
		body('threadParentId').optional().isString(),
	],

	getMessages: [
		param('channelId').isString().trim().notEmpty(),
		query('search').optional().isString(),
		query('page').optional().toInt().isInt({ min: 1 }),
		query('limit').optional().toInt().isInt({ min: 1, max: 200 }),
	],

	reactMessage: [
		param('channelId').isString().trim().notEmpty(),
		param('messageId').isString().trim().notEmpty(),
		body('emoji').isString().trim().notEmpty(),
		body('userId').isString().trim().notEmpty(),
	],

	updatePresence: [
		body('userId').isString().trim().notEmpty(),
		body('status').optional().isIn(['online', 'away', 'busy', 'offline']),
	],

	listPresence: [],

	joinChannel: [
		param('channelId').isString().trim().notEmpty(),
		body('userId').isString().trim().notEmpty(),
	],

	leaveChannel: [
		param('channelId').isString().trim().notEmpty(),
		body('userId').isString().trim().notEmpty(),
	],

	listMembers: [param('channelId').isString().trim().notEmpty()],

	listThread: [
		param('channelId').isString().trim().notEmpty(),
		param('parentId').isString().trim().notEmpty(),
		query('page').optional().toInt().isInt({ min: 1 }),
		query('limit').optional().toInt().isInt({ min: 1, max: 200 }),
	],

	search: [
		query('q').isString().trim().notEmpty(),
		query('channelId').optional().isString(),
		query('page').optional().toInt().isInt({ min: 1 }),
		query('limit').optional().toInt().isInt({ min: 1, max: 200 }),
	],

	postAttachments: [
		param('channelId').isString().trim().notEmpty(),
		body('senderId').isString().trim().notEmpty(),
		// files check will be done after multer in route or controller
	],
};

module.exports = chatValidator;
