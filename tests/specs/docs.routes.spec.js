const request = require('supertest');
const app = require('../../src/app');

describe('Docs routes', () => {
  it('GET /api/v1/docs/ serves Swagger UI', async () => {
    const res = await request(app).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toMatch(/Swagger UI/i);
  });
});
