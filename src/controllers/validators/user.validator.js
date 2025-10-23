/**
 * File: user.validator.js
 * Description: Validation rules for User controller endpoints; enforce payload schema and types.
 * Dependencies: express-validator
 * Usage: router.post('/users', userValidator.createUser, userController.createUser)
 */
const { body } = require('express-validator');

const userValidator = {
  /**
   * Validate body for creating a user.
   */
  createUser: [
    body('name')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('name is required (non-empty string)'),
    body('email')
      .isEmail()
      .withMessage('email must be a valid email address'),
  ],

  /**
   * No validation for GET users.
   */
  getUsers: [],
};

module.exports = userValidator;