const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const path = require('path');
const request = require('supertest');
const app = require('../../src/app');

describe('Upload Routes', () => {
  let tmpFile;

  beforeAll(async () => {
    // Create a tiny temp file to upload
    tmpFile = path.join(os.tmpdir(), `easeit-test-${Date.now()}.txt`);
    await fsp.writeFile(tmpFile, 'hello world', 'utf8');
  });

  afterAll(async () => {
    try { await fsp.unlink(tmpFile); } catch (_) {}
  });

  test('POST /api/v1/upload/single should accept a file and return public URL', async () => {
    const res = await request(app)
      .post('/api/v1/upload/single')
      .attach('file', tmpFile);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('filename');
    expect(res.body).toHaveProperty('url');
    expect(res.body.url).toMatch(/^\/static\/uploads\//);
  });

  test('POST /api/v1/upload/multiple should accept files and return count', async () => {
    const res = await request(app)
      .post('/api/v1/upload/multiple')
      .attach('files', tmpFile)
      .attach('files', tmpFile);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('count');
    expect(res.body.count).toBeGreaterThanOrEqual(2);
    expect(res.body.files[0].url).toMatch(/^\/static\/uploads\//);
  });
});
