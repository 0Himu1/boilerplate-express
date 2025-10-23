const mongoose = require('mongoose');
const User = require('../../src/models/user.model');

describe('User model', () => {
  it('should be a Mongoose model with expected schema paths', () => {
    expect(User).toBeDefined();
    expect(User.modelName).toBe('User');
    const paths = Object.keys(User.schema.paths);
    expect(paths).toContain('name');
    expect(paths).toContain('email');
    expect(User.schema.path('email').instance).toBe('String');
  });
});
