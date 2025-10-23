const { validationResult } = require('express-validator');
const userService = require('../services/user.service');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');

exports.getUsers = catchAsync(async (req, res) => {
  const users = await userService.getAllUsers();
  res.json(users);
});

exports.createUser = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed');
  }
  const user = await userService.createUser(req.body);
  res.status(201).json(user);
});