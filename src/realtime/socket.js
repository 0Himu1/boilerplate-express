const { Server } = require('socket.io');
const eventBus = require('../utils/eventBus');
const chat = require('../services/chat.service');
const presence = require('../services/presence.service');

function initSocket(server) {
	const io = new Server(server, {
		cors: { origin: '*', methods: ['GET', 'POST'] },
	});

	// Bridge service events to sockets
	eventBus.on('chat.channel.created', ({ channel }) => {
		io.emit('chat:channel', channel);
	});

	eventBus.on('chat.message.created', ({ message }) => {
		io.to(roomForChannel(message.channelId)).emit('chat:message', message);
	});

	eventBus.on('chat.channel.joined', ({ channelId, userId }) => {
		io.to(roomForChannel(channelId)).emit('chat:member.joined', {
			channelId,
			userId,
		});
	});
	eventBus.on('chat.channel.left', ({ channelId, userId }) => {
		io.to(roomForChannel(channelId)).emit('chat:member.left', {
			channelId,
			userId,
		});
	});

	eventBus.on('notification.created', notif => {
		io.to(userRoom(notif.userId)).emit('notification', notif);
	});

	eventBus.on(
		'chat.message.reaction',
		({ messageId, channelId, emoji, userId }) => {
			io.to(roomForChannel(channelId)).emit('chat:reaction', {
				messageId,
				channelId,
				emoji,
				userId,
			});
		}
	);

	eventBus.on('presence.changed', evt => {
		io.emit('presence:changed', evt);
	});

	// Monitoring: bridge logs and timeseries to clients
	eventBus.on('monitor.log', entry => {
		io.emit('monitor:log', entry);
	});
	eventBus.on('monitor.alert', entry => {
		io.emit('monitor:alert', entry);
	});
	eventBus.on('monitor.ts', ({ point }) => {
		io.emit('monitor:timeseries', point);
	});

	io.on('connection', socket => {
		const userId = socket.handshake.query.userId || '';
		if (userId) {
			presence.setStatus(userId, 'online');
			socket.join(userRoom(userId));
		}

		socket.on('disconnect', () => {
			if (userId) presence.markDisconnect(userId);
		});

		// Rooms: channels
		socket.on('chat:join', ({ channelId }) => {
			if (!channelId) return;
			socket.join(roomForChannel(channelId));
			socket.emit('chat:joined', { channelId });
		});

		socket.on('chat:leave', ({ channelId }) => {
			if (!channelId) return;
			socket.leave(roomForChannel(channelId));
			socket.emit('chat:left', { channelId });
		});

		// Send message via socket (alternative to HTTP)
		socket.on('chat:send', async (payload, cb) => {
			try {
				const {
					channelId,
					senderId,
					content,
					mentions = [],
					attachments = [],
					threadParentId,
				} = payload || {};
				const msg = chat.createMessage({
					channelId,
					senderId,
					content,
					mentions,
					attachments,
					threadParentId,
				});
				if (typeof cb === 'function') cb({ ok: true, message: msg });
			} catch (err) {
				if (typeof cb === 'function') cb({ ok: false, error: err.message });
			}
		});

		socket.on('chat:reaction', async (payload, cb) => {
			try {
				const { channelId, messageId, emoji, userId } = payload || {};
				const msg = chat.addReaction({ channelId, messageId, emoji, userId });
				if (typeof cb === 'function') cb({ ok: true, message: msg });
			} catch (err) {
				if (typeof cb === 'function') cb({ ok: false, error: err.message });
			}
		});

		socket.on('typing', ({ channelId, userId }) => {
			if (!channelId || !userId) return;
			io.to(roomForChannel(channelId)).emit('typing', { channelId, userId });
		});

		socket.on('presence:update', ({ userId, status }, cb) => {
			try {
				const p = presence.setStatus(userId, status || 'online');
				if (typeof cb === 'function')
					cb({ ok: true, presence: { userId, ...p } });
			} catch (err) {
				if (typeof cb === 'function') cb({ ok: false, error: err.message });
			}
		});

		// Minimal WebRTC signaling for calls/screenshare
		socket.on('call:invite', ({ targetUserId, channelId }) => {
			if (!targetUserId) return;
			io.to(userRoom(targetUserId)).emit('call:invite', {
				from: userId,
				channelId,
			});
		});
		socket.on('call:offer', ({ targetUserId, sdp }) => {
			if (!targetUserId || !sdp) return;
			io.to(userRoom(targetUserId)).emit('call:offer', { from: userId, sdp });
		});
		socket.on('call:answer', ({ targetUserId, sdp }) => {
			if (!targetUserId || !sdp) return;
			io.to(userRoom(targetUserId)).emit('call:answer', { from: userId, sdp });
		});
		socket.on('call:candidate', ({ targetUserId, candidate }) => {
			if (!targetUserId || !candidate) return;
			io.to(userRoom(targetUserId)).emit('call:candidate', {
				from: userId,
				candidate,
			});
		});
		socket.on('call:end', ({ targetUserId }) => {
			if (!targetUserId) return;
			io.to(userRoom(targetUserId)).emit('call:end', { from: userId });
		});
	});

	return io;
}

function roomForChannel(channelId) {
	return `channel:${channelId}`;
}
function userRoom(userId) {
	return `user:${userId}`;
}

module.exports = { initSocket };
