const express = require('express');
const userRoutes = require('./user.routes');
const monitorRoutes = require('./monitor.routes');
const docsRoutes = require('./docs.routes');
const uploadRoutes = require('./upload.routes');
const chatRoutes = require('./chat.routes');

const router = express.Router();

router.use('/users', userRoutes);
router.use('/monitor', monitorRoutes);
router.use('/docs', docsRoutes);
router.use('/upload', uploadRoutes);
router.use('/chat', chatRoutes);

module.exports = router;
