/*
 * Seed chat data into MongoDB.
 * Usage:
 *   MONGO_URI=mongodb://localhost:27017/easeit_chat npm run seed:chat
 * Optional flags:
 *   --reset  Delete existing Users, Channels, and Messages before seeding
 */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

dotenv.config({ override: true });

const config = require('../src/config');
const User = require('../src/models/user.model');
const ChatChannel = require('../src/models/chat/channel.model');
const ChatMessage = require('../src/models/chat/message.model');
const { uploadsDir } = require('../src/config/multerconfig');

async function ensureSampleUpload() {
  try {
    const samplePath = path.join(uploadsDir, 'seed-hello.txt');
    if (!fs.existsSync(samplePath)) {
      fs.writeFileSync(samplePath, 'hello from seed script', 'utf8');
      console.log('Created sample upload file:', samplePath);
    }
    return '/static/uploads/seed-hello.txt';
  } catch (err) {
    console.warn('Could not create sample upload file:', err.message);
    return null;
  }
}

async function connect(uri) {
  if (!uri) {
    uri = 'mongodb://localhost:27017/easeit_chat';
    console.log('MONGO_URI not set; using default', uri);
  }
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  console.log('Connected to MongoDB');
}

async function upsertUsers() {
  const usersData = [
    { name: 'Alice', email: 'alice@example.com' },
    { name: 'Bob', email: 'bob@example.com' },
    { name: 'Charlie', email: 'charlie@example.com' },
    { name: 'Dana', email: 'dana@example.com' },
    { name: 'Eve', email: 'eve@example.com' },
  ];
  const results = [];
  for (const u of usersData) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: u },
      { upsert: true, new: true }
    );
    results.push(doc);
  }
  return results;
}

async function upsertChannels() {
  const channelsData = [
    {
      name: 'general',
      description: 'General discussion',
      isPrivate: false,
      memberIds: ['alice', 'bob', 'charlie'],
      space: 'default',
    },
    {
      name: 'random',
      description: 'Random banter',
      isPrivate: false,
      memberIds: ['dana', 'eve'],
      space: 'default',
    },
    {
      name: 'support',
      description: 'Support Q&A',
      isPrivate: true,
      memberIds: ['alice', 'dana'],
      space: 'default',
    },
  ];
  const results = [];
  for (const ch of channelsData) {
    let doc = await ChatChannel.findOne({ name: ch.name, space: ch.space });
    if (!doc) {
      doc = await ChatChannel.create(ch);
    }
    results.push(doc);
  }
  return results;
}

async function seedMessages(channels, sampleUrl) {
  for (const ch of channels) {
    const count = await ChatMessage.countDocuments({ channelId: ch._id });
    if (count > 0) {
      console.log(`Channel ${ch.name} already has ${count} messages; skipping seeding messages.`);
      continue;
    }
    // Base messages
    const m1 = await ChatMessage.create({
      channelId: ch._id,
      senderId: 'alice',
      content: `Welcome to #${ch.name}! @bob take a look.`,
      mentions: ['bob'],
      attachments: sampleUrl
        ? [
            {
              url: sampleUrl,
              type: 'file',
              filename: 'seed-hello.txt',
              size: 21,
            },
          ]
        : [],
    });

    await ChatMessage.create({
      channelId: ch._id,
      senderId: 'bob',
      content: 'Thanks Alice! This looks great.',
      reactions: [{ emoji: '👍', userIds: ['alice'] }],
      threadParentId: m1._id,
    });

    await ChatMessage.create({
      channelId: ch._id,
      senderId: 'charlie',
      content: 'I will prepare a summary later today.',
    });

    console.log(`Seeded messages for channel #${ch.name}`);
  }
}

async function main() {
  try {
    const uri = config.mongoURI;
    await connect(uri);

    const sampleUrl = await ensureSampleUpload();

    if (process.argv.includes('--reset')) {
      await Promise.all([
        User.deleteMany({}),
        ChatMessage.deleteMany({}),
        ChatChannel.deleteMany({}),
      ]);
      console.log('Reset existing collections');
    }

    const users = await upsertUsers();
    console.log(`Upserted ${users.length} users`);

    const channels = await upsertChannels();
    console.log(`Upserted ${channels.length} channels`);

    await seedMessages(channels, sampleUrl);

    console.log('Seeding completed');
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

main();
