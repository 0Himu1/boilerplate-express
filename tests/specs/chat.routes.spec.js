const request = require('supertest');
const app = require('../../src/app');

describe('Chat routes', () => {
  let channelId;
  let messageId;

  it('POST /api/v1/chat/channels should create a channel', async () => {
    const res = await request(app)
      .post('/api/v1/chat/channels')
      .send({ name: 'general', description: 'General chat', space: 'team' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('general');
    channelId = res.body.id;
  });

  it('POST /api/v1/chat/channels/:id/messages should post a message', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/messages`)
      .send({ senderId: 'u1', content: 'Hello world', mentions: ['u2'] });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.content).toMatch(/Hello/);
    messageId = res.body.id;
  });

  it('GET /api/v1/chat/channels/:id/messages should list messages', async () => {
    const res = await request(app).get(`/api/v1/chat/channels/${channelId}/messages`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/chat/channels/:id/messages/:messageId/reactions should add a reaction', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/messages/${messageId}/reactions`)
      .send({ emoji: '👍', userId: 'u2' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('reactions');
    const thumbs = res.body.reactions.find(r => r.emoji === '👍');
    expect(thumbs).toBeDefined();
    expect(thumbs.userIds).toContain('u2');
  });

  it('POST /api/v1/chat/channels/:id/join should add member', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/join`)
      .send({ userId: 'u3' });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.memberIds)).toBe(true);
    expect(res.body.memberIds).toContain('u3');

    const members = await request(app)
      .get(`/api/v1/chat/channels/${channelId}/members`);
    expect(members.status).toBe(200);
    expect(members.body.items).toContain('u3');
  });

  it('POST /api/v1/chat/channels/:id/leave should remove member', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/leave`)
      .send({ userId: 'u3' });
    expect(res.status).toBe(200);
    expect(res.body.memberIds).not.toContain('u3');
  });

  it('GET /api/v1/chat/channels/:id/threads/:parentId should list thread messages', async () => {
    const resPost = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/messages`)
      .send({ senderId: 'u2', content: 'Reply in thread', threadParentId: messageId });
    expect(resPost.status).toBe(201);

    const res = await request(app)
      .get(`/api/v1/chat/channels/${channelId}/threads/${messageId}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/chat/search should find messages globally', async () => {
    const res = await request(app)
      .get(`/api/v1/chat/search?q=Hello`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.find(m => m.content && m.content.includes('Hello'))).toBeTruthy();
  });

  it('POST /api/v1/chat/channels/:id/attachments should create message with attachments', async () => {
    const res = await request(app)
      .post(`/api/v1/chat/channels/${channelId}/attachments`)
      .field('senderId', 'u1')
      .attach('files', Buffer.from('hello world'), 'note.txt');
    expect(res.status).toBe(201);
    expect(Array.isArray(res.body.attachments)).toBe(true);
    expect(res.body.attachments.length).toBeGreaterThanOrEqual(1);
  });
  it('Presence endpoints should update and list status', async () => {
    const res1 = await request(app)
      .post('/api/v1/chat/presence')
      .send({ userId: 'u1', status: 'away' });
    expect(res1.status).toBe(200);
    expect(res1.body).toHaveProperty('status', 'away');

    const res2 = await request(app).get('/api/v1/chat/presence');
    expect(res2.status).toBe(200);
    expect(Array.isArray(res2.body.items)).toBe(true);
    const u1 = res2.body.items.find(p => p.userId === 'u1');
    expect(u1).toBeDefined();
    expect(u1.status).toBe('away');
  });
});
