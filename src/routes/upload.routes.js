const express = require('express');
const path = require('path');
const {
	singleUpload,
	multiUpload,
	uploadsDir,
} = require('../config/multerconfig');
const uploadValidator = require('../controllers/validators/upload.validator');

const router = express.Router();

// POST /api/v1/upload/single
router.post(
	'/single',
	singleUpload('file'),
	uploadValidator.single,
	(req, res) => {
		if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
		const file = req.file;
		const publicUrl = `/static/uploads/${file.filename}`;
		res.json({
			filename: file.filename,
			originalname: file.originalname,
			mimetype: file.mimetype,
			size: file.size,
			url: publicUrl,
		});
	}
);

// POST /api/v1/upload/multiple
router.post(
	'/multiple',
	multiUpload('files', 10),
	uploadValidator.multiple,
	(req, res) => {
		const files = (req.files || []).map(f => ({
			filename: f.filename,
			originalname: f.originalname,
			mimetype: f.mimetype,
			size: f.size,
			url: `/static/uploads/${f.filename}`,
		}));
		if (!files.length)
			return res.status(400).json({ message: 'No files uploaded' });
		res.json({ count: files.length, files });
	}
);

module.exports = router;
