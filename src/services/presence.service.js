const eventBus = require('../utils/eventBus');

// Simple in-memory presence store
const presence = new Map(); // userId -> { status, lastSeen }

function setStatus(userId, status = 'online') {
	const p = { status, lastSeen: Date.now() };
	presence.set(userId, p);
	eventBus.emit('presence.changed', { userId, ...p });
	return p;
}

function getStatus(userId) {
	return presence.get(userId) || { status: 'offline', lastSeen: 0 };
}

function listAll() {
	return Array.from(presence.entries()).map(([userId, p]) => ({
		userId,
		...p,
	}));
}

function markDisconnect(userId) {
	if (!userId) return;
	const p = { status: 'offline', lastSeen: Date.now() };
	presence.set(userId, p);
	eventBus.emit('presence.changed', { userId, ...p });
}

module.exports = { setStatus, getStatus, listAll, markDisconnect };
