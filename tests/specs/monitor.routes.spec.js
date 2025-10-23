const request = require('supertest');
const app = require('../../src/app');

describe('Monitor routes', () => {
  it('GET /api/v1/monitor/metrics.json returns snapshot JSON', async () => {
    const res = await request(app).get('/api/v1/monitor/metrics.json');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toHaveProperty('totalRequests');
  });

  it('GET /api/v1/monitor/timeseries returns items', async () => {
    const res = await request(app).get('/api/v1/monitor/timeseries');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(Array.isArray(res.body.items)).toBe(true);
  });
});
