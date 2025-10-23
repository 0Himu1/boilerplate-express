const request = require('supertest');
const app = require('../../src/app');

describe('Web routes', () => {
  it('GET / should render landing page', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Welcome to EaseIt');
  });

  it('GET /docs should render documentation page', async () => {
    const res = await request(app).get('/docs');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Documentation');
  });
});
