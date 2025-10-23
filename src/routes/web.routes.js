const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

router.get('/', (req, res) => {
	res.render('index', {
		title: 'EaseIt | Landing',
	});
});

router.get('/knowledge', (req, res) => {
	res.render('knowledge', {
		title: 'Knowledge Base',
	});
});

router.get('/docs', (req, res) => {
	res.render('docs', {
		title: 'Documentation',
	});
});

router.get('/readme', async (req, res, next) => {
	try {
		const readmePath = path.join(__dirname, '..', '..', 'README.md');
		const md = await fs.promises.readFile(readmePath, 'utf-8');
		const html = marked.parse(md, {
			gfm: true,
			headerIds: false,
			mangle: false,
		});
		res.render('readme', { title: 'Project README', html });
	} catch (err) {
		next(err);
	}
});

module.exports = router;
