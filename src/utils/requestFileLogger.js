const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const logger = require('./logger');

// Allow overriding log directory via environment for tests or deployment
const LOG_DIR = process.env.LOG_DIR
  ? path.resolve(process.env.LOG_DIR)
  : path.join(__dirname, '..', '..', 'logs');
const MAX_DAYS = Number(process.env.LOG_MAX_DAYS || 14);
const MAX_TOTAL_MB = Number(process.env.LOG_MAX_TOTAL_MB || 200);

function ensureDirSync() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function fileForDate(ts) {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const name = `requests-${yyyy}-${mm}-${dd}.ndjson`;
  return path.join(LOG_DIR, name);
}

async function init() {
  ensureDirSync();
  await rotate();
}

async function rotate() {
  try {
    const entries = await fsp.readdir(LOG_DIR);
    const files = entries
      .filter((f) => f.startsWith('requests-') && f.endsWith('.ndjson'))
      .map((f) => ({ name: f, full: path.join(LOG_DIR, f), mtime: fs.statSync(path.join(LOG_DIR, f)).mtimeMs }))
      .sort((a, b) => a.mtime - b.mtime);

    // Delete files older than MAX_DAYS
    const cutoff = Date.now() - MAX_DAYS * 24 * 60 * 60 * 1000;
    for (const f of files) {
      if (f.mtime < cutoff) {
        try { await fsp.unlink(f.full); } catch (e) { logger.warn('Rotation unlink failed: %s', e.message); }
      }
    }

    // Enforce MAX_TOTAL_MB by deleting oldest until under limit
    const updatedEntries = await fsp.readdir(LOG_DIR);
    const updatedFiles = updatedEntries
      .filter((f) => f.startsWith('requests-') && f.endsWith('.ndjson'))
      .map((f) => ({ name: f, full: path.join(LOG_DIR, f), size: fs.statSync(path.join(LOG_DIR, f)).size }))
      .sort((a, b) => a.size - b.size);

    const totalBytes = updatedFiles.reduce((acc, f) => acc + f.size, 0);
    const limitBytes = MAX_TOTAL_MB * 1024 * 1024;
    if (totalBytes > limitBytes) {
      let bytes = totalBytes;
      // delete smallest first? prefer oldest; recompute ordered by mtime
      const byTime = updatedFiles
        .map((f) => ({ ...f, mtime: fs.statSync(f.full).mtimeMs }))
        .sort((a, b) => a.mtime - b.mtime);
      for (const f of byTime) {
        if (bytes <= limitBytes) break;
        try { await fsp.unlink(f.full); bytes -= f.size; } catch (e) { logger.warn('Rotation unlink failed: %s', e.message); }
      }
    }
  } catch (err) {
    logger.warn('Rotation failed: %s', err.message);
  }
}

async function logRequest({ ts, method, route, url, status, durationMs }) {
  try {
    ensureDirSync();
    const file = fileForDate(ts || Date.now());
    const line = JSON.stringify({ ts, method, route, url, status, durationMs }) + '\n';
    await fsp.appendFile(file, line, 'utf8');
  } catch (err) {
    logger.error('Request file log failed: %s', err.message);
  }
}

function pickFilesInRange(startTs, endTs) {
  // naive: gather all request files and filter by date substring
  const files = fs.readdirSync(LOG_DIR).filter((f) => f.startsWith('requests-') && f.endsWith('.ndjson'));
  if (!files.length) return [];
  const startDate = startTs ? new Date(Number(startTs)) : null;
  const endDate = endTs ? new Date(Number(endTs)) : null;
  const inRange = files.filter((f) => {
    const m = f.match(/requests-(\d{4})-(\d{2})-(\d{2})\.ndjson/);
    if (!m) return false;
    const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`).getTime();
    if (startDate && dt < new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime()) return false;
    if (endDate && dt > new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime()) return false;
    return true;
  });
  // If no range provided, only include today's file
  if (!startDate && !endDate) {
    const todayFile = path.basename(fileForDate(Date.now()));
    return inRange.includes(todayFile) ? [todayFile] : [todayFile].filter((f) => files.includes(f));
  }
  return inRange;
}

async function readLines(filePath) {
  try {
    const content = await fsp.readFile(filePath, 'utf8');
    return content.split(/\r?\n/).filter(Boolean);
  } catch (err) {
    return [];
  }
}

async function queryFileLogs({ start, end, status, method, route, search, page = 1, limit = 200, sort = 'desc' }) {
  ensureDirSync();
  const files = pickFilesInRange(start, end);
  let rows = [];
  for (const name of files) {
    const full = path.join(LOG_DIR, name);
    const lines = await readLines(full);
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        rows.push(obj);
      } catch (_) {}
    }
  }
  const startTs = start ? Number(start) : 0;
  const endTs = end ? Number(end) : Number.MAX_SAFE_INTEGER;
  const term = (search || '').toLowerCase();
  rows = rows.filter((l) => {
    if (l.ts < startTs || l.ts > endTs) return false;
    if (status && String(l.status) !== String(status)) return false;
    if (method && String(l.method).toUpperCase() !== String(method).toUpperCase()) return false;
    if (route && String(l.route) !== String(route)) return false;
    if (term && !JSON.stringify(l).toLowerCase().includes(term)) return false;
    return true;
  });
  rows.sort((a, b) => (sort === 'asc' ? a.ts - b.ts : b.ts - a.ts));
  const total = rows.length;
  const p = Number(page);
  const l = Number(limit);
  const offset = (p - 1) * l;
  const items = rows.slice(offset, offset + l);
  return { page: p, limit: l, total, items };
}

module.exports = { init, logRequest, queryFileLogs, rotate, LOG_DIR };