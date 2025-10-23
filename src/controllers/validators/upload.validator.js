/**
 * File: upload.validator.js
 * Description: Validation middleware for upload routes.
 */

const uploadValidator = {
  single: [
    (req, res, next) => {
      if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
      next();
    },
  ],
  multiple: [
    (req, res, next) => {
      const files = req.files || [];
      if (!files.length) return res.status(400).json({ message: 'No files uploaded' });
      next();
    },
  ],
};

module.exports = uploadValidator;
