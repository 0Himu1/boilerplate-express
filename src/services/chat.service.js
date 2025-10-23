const { randomUUID } = require('crypto');
const eventBus = require('../utils/eventBus');
const notificationsService = require('./notifications.service');

// In-memory stores for channels and messages (to avoid DB in tests)
const channels = new Map(); // id -> { id, name, description, isPrivate, memberIds, space }
const messages = new Map(); // channelId -> [message]

function createChannel({
	name,
	description = '',
	isPrivate = false,
	memberIds = [],
	space = 'default',
}) {
	const id = randomUUID();
	const channel = {
		id,
		name,
		description,
		isPrivate,
		memberIds,
		space,
		createdAt: Date.now(),
	};
	channels.set(id, channel);
	messages.set(id, messages.get(id) || []);
	eventBus.emit('chat.channel.created', { channel });
	return channel;
}

function listChannels({ space } = {}) {
	const arr = Array.from(channels.values());
	return space ? arr.filter(c => c.space === space) : arr;
}

function createMessage({
	channelId,
	senderId,
	content = '',
	mentions = [],
	attachments = [],
	threadParentId = null,
}) {
	if (!channels.has(channelId)) throw new Error('Channel not found');
	const msg = {
		id: randomUUID(),
		channelId,
		senderId,
		content,
		mentions,
		attachments,
		threadParentId,
		reactions: [],
		createdAt: Date.now(),
	};
	const arr = messages.get(channelId) || [];
	arr.push(msg);
	messages.set(channelId, arr);
	// Create mention notifications for each mentioned user
	if (Array.isArray(mentions) && mentions.length) {
		mentions.forEach(uid => {
			try {
				notificationsService.createNotification({
					userId: uid,
					type: 'mention',
					title: 'You were mentioned',
					body: content || '',
					meta: { channelId, messageId: msg.id, senderId },
				});
			} catch (e) {
				// swallow notification errors to not block message creation
			}
		});
	}
	eventBus.emit('chat.message.created', { message: msg });
	return msg;
}

function listMessages({ channelId, search = '', limit = 50, page = 1 }) {
	const arr = messages.get(channelId) || [];
	let filtered = arr;
	if (search && search.trim()) {
		const q = search.trim().toLowerCase();
		filtered = filtered.filter(m =>
			(m.content || '').toLowerCase().includes(q)
		);
	}
	const start = (page - 1) * limit;
	const items = filtered.slice(start, start + limit);
	return { total: filtered.length, items, page, limit };
}

function addReaction({ channelId, messageId, emoji, userId }) {
	const arr = messages.get(channelId) || [];
	const msg = arr.find(m => m.id === messageId);
	if (!msg) throw new Error('Message not found');
	let entry = msg.reactions.find(r => r.emoji === emoji);
	if (!entry) {
		entry = { emoji, userIds: [] };
		msg.reactions.push(entry);
	}
	if (!entry.userIds.includes(userId)) entry.userIds.push(userId);
	eventBus.emit('chat.message.reaction', {
		messageId,
		channelId,
		emoji,
		userId,
	});
	return msg;
}

function joinChannel({ channelId, userId }) {
	const ch = channels.get(channelId);
	if (!ch) throw new Error('Channel not found');
	if (!ch.memberIds.includes(userId)) ch.memberIds.push(userId);
	eventBus.emit('chat.channel.joined', { channelId, userId });
	return ch;
}

function leaveChannel({ channelId, userId }) {
	const ch = channels.get(channelId);
	if (!ch) throw new Error('Channel not found');
	ch.memberIds = ch.memberIds.filter(id => id !== userId);
	eventBus.emit('chat.channel.left', { channelId, userId });
	return ch;
}

function listMembers({ channelId }) {
	const ch = channels.get(channelId);
	if (!ch) throw new Error('Channel not found');
	return ch.memberIds.slice();
}

function listThread({ channelId, threadParentId, limit = 50, page = 1 }) {
	const arr = messages.get(channelId) || [];
	const filtered = arr.filter(m => m.threadParentId === threadParentId);
	const start = (page - 1) * limit;
	const items = filtered.slice(start, start + limit);
	return { total: filtered.length, items, page, limit };
}

function searchMessages({ query, channelId = null, limit = 50, page = 1 }) {
	const q = (query || '').trim().toLowerCase();
	let pool = [];
	if (channelId) pool = messages.get(channelId) || [];
	else {
		for (const arr of messages.values()) pool = pool.concat(arr);
	}
	const filtered = q
		? pool.filter(m => (m.content || '').toLowerCase().includes(q))
		: pool;
	const start = (page - 1) * limit;
	const items = filtered.slice(start, start + limit);
	return { total: filtered.length, items, page, limit };
}

module.exports = {
	createChannel,
	listChannels,
	createMessage,
	listMessages,
	addReaction,
	joinChannel,
	leaveChannel,
	listMembers,
	listThread,
	searchMessages,
};
