const User = require('../models/user.model');
const eventBus = require('../utils/eventBus');

const getAllUsers = async () => {
  const users = await User.find();
  return users;
};

const createUser = async (payload) => {
  const user = new User(payload);
  await user.save();
  eventBus.emit('user.created', user);
  return user;
};

module.exports = { getAllUsers, createUser };