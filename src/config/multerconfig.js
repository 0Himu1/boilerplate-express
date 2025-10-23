const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Resolve uploads directory at project root so large files aren't checked in
// and can be easily git-ignored. Served under /static/uploads via app.js.
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

function ensureUploadsDir() {
	try {
		fs.mkdirSync(uploadsDir, { recursive: true });
	} catch (_) {
		// ignore
	}
}
ensureUploadsDir();

// Generate safe filenames: <timestamp>-<random>-<original-ext>
function makeFilename(originalName) {
	const ext = path.extname(originalName) || '';
	const base = path
		.basename(originalName, ext)
		.replace(/[^a-zA-Z0-9-_]+/g, '-')
		.slice(0, 40);
	const stamp = Date.now();
	const rand = Math.random().toString(36).slice(2, 8);
	return `${stamp}-${base}-${rand}${ext}`;
}

const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, uploadsDir);
	},
	filename: function (req, file, cb) {
		cb(null, makeFilename(file.originalname));
	},
});

// Accept common images and documents; otherwise allow as generic binary
function fileFilter(req, file, cb) {
	const allowed = [
		// images
		'image/png',
		'image/jpeg',
		'image/gif',
		'image/webp',
		'image/svg+xml',
		// docs
		'application/pdf',
		'text/plain',
		'application/msword',
		'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'application/vnd.ms-excel',
		'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	];
	if (allowed.includes(file.mimetype)) return cb(null, true);
	// Fallback: accept but mark as generic
	return cb(null, true);
}

const upload = multer({
	storage,
	fileFilter,
	limits: {
		fileSize: Number(process.env.UPLOAD_MAX_MB || 20) * 1024 * 1024,
		files: Number(process.env.UPLOAD_MAX_FILES || 10),
	},
});

function singleUpload(field = 'file') {
	return upload.single(field);
}

function multiUpload(
	field = 'files',
	max = Number(process.env.UPLOAD_MAX_FILES || 10)
) {
	return upload.array(field, max);
}

module.exports = {
	upload,
	singleUpload,
	multiUpload,
	uploadsDir,
};
