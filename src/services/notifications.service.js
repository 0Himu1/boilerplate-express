const eventBus = require('../utils/eventBus');
const { randomUUID } = require('crypto');

// In-memory notifications store: Map<userId, Array<notification>>
const notifications = new Map();

function createNotification({ userId, type, title, body, meta = {} }) {
  if (!userId) throw new Error('userId is required');
  const notif = {
    id: randomUUID(),
    userId,
    type: type || 'info',
    title: title || '',
    body: body || '',
    meta,
    read: false,
    createdAt: new Date().toISOString(),
  };
  const arr = notifications.get(userId) || [];
  arr.push(notif);
  notifications.set(userId, arr);
  eventBus.emit('notification.created', notif);
  return notif;
}

function listNotifications({ userId, unreadOnly = false, page = 1, limit = 50 }) {
  const arr = notifications.get(userId) || [];
  const filtered = unreadOnly ? arr.filter(n => !n.read) : arr;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);
  return { total: filtered.length, items, page, limit };
}

function markRead({ userId, notificationId }) {
  const arr = notifications.get(userId) || [];
  const idx = arr.findIndex(n => n.id === notificationId);
  if (idx >= 0) {
    arr[idx].read = true;
    notifications.set(userId, arr);
    eventBus.emit('notification.read', arr[idx]);
    return arr[idx];
  }
  throw new Error('Notification not found');
}

module.exports = {
  createNotification,
  listNotifications,
  markRead,
};
