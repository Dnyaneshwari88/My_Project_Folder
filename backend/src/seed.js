/**
 * Optional seed script to populate sample users and posts in MongoDB.
 * Usage: npm run seed
 * Note: Strictly writes only to `users` and `posts` collections.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Post = require('./models/Post');

const SAMPLE_USERS = [
  {
    username: 'aarav_dev',
    email: 'aarav@example.com',
    password: 'password123',
    bio: 'Building full-stack web apps & exploring new tech stacks.',
  },
  {
    username: 'priya_design',
    email: 'priya@example.com',
    password: 'password123',
    bio: 'UI/UX enthusiast who loves clean layouts and coffee.',
  },
  {
    username: 'rohan_codes',
    email: 'rohan@example.com',
    password: 'password123',
    bio: 'MERN developer sharing daily progress and tips.',
  },
  {
    username: 'meera_creates',
    email: 'meera@example.com',
    password: 'password123',
    bio: 'Content creator, photographer & TaskPlanet community member.',
  },
];

async function seed() {
  try {
    await connectDB();

    const createdUsers = [];
    for (const data of SAMPLE_USERS) {
      let user = await User.findOne({ email: data.email });
      if (!user) {
        user = await User.create(data);
        console.log(`Created user: ${user.username}`);
      } else {
        console.log(`User already exists: ${user.username}`);
      }
      createdUsers.push(user);
    }

    const existingPostsCount = await Post.countDocuments();
    if (existingPostsCount > 0) {
      console.log(`Database already has ${existingPostsCount} posts. Skipping sample posts.`);
      return;
    }

    const [aarav, priya, rohan, meera] = createdUsers;
    const now = Date.now();
    const min = 60 * 1000;

    const samplePosts = [
      {
        author: { userId: priya._id, username: priya.username, avatarColor: priya.avatarColor },
        content:
          'Just wrapped up a clean new mobile-first social feed layout inspired by TaskPlanet! Soft rounded cards, instant likes, and zero clutter make all the difference. What feature do you love most in a social feed?',
        imageUrl: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1000&q=80',
        likes: [
          { userId: aarav._id, username: aarav.username, avatarColor: aarav.avatarColor, likedAt: new Date(now - 10 * min) },
          { userId: rohan._id, username: rohan.username, avatarColor: rohan.avatarColor, likedAt: new Date(now - 8 * min) },
          { userId: meera._id, username: meera.username, avatarColor: meera.avatarColor, likedAt: new Date(now - 5 * min) },
        ],
        comments: [
          {
            userId: aarav._id,
            username: aarav.username,
            avatarColor: aarav.avatarColor,
            text: 'Love the spacing and instant feedback on interactions!',
            createdAt: new Date(now - 7 * min),
          },
          {
            userId: meera._id,
            username: meera.username,
            avatarColor: meera.avatarColor,
            text: 'Clean mobile bottom nav makes browsing super smooth.',
            createdAt: new Date(now - 3 * min),
          },
        ],
        likesCount: 3,
        commentsCount: 2,
        createdAt: new Date(now - 18 * min),
      },
      {
        author: { userId: aarav._id, username: aarav.username, avatarColor: aarav.avatarColor },
        content:
          'Quick MongoDB tip for beginners: when your app only needs two collections (`users` and `posts`), embedding likes and comments right inside the post document keeps feed queries fast with zero expensive joins!',
        imageUrl: '',
        likes: [
          { userId: rohan._id, username: rohan.username, likedAt: new Date(now - 45 * min) },
          { userId: priya._id, username: priya.username, likedAt: new Date(now - 30 * min) },
        ],
        comments: [
          {
            userId: rohan._id,
            username: rohan.username,
            avatarColor: rohan.avatarColor,
            text: 'Also makes pagination super clean with indexed `createdAt`!',
            createdAt: new Date(now - 25 * min),
          },
        ],
        likesCount: 2,
        commentsCount: 1,
        createdAt: new Date(now - 75 * min),
      },
      {
        author: { userId: meera._id, username: meera.username, avatarColor: meera.avatarColor },
        content: 'Golden hour workspace setup for finishing tonight’s internship task.',
        imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
        likes: [
          { userId: priya._id, username: priya.username, likedAt: new Date(now - 120 * min) },
        ],
        comments: [],
        likesCount: 1,
        commentsCount: 0,
        createdAt: new Date(now - 180 * min),
      },
      {
        author: { userId: rohan._id, username: rohan.username, avatarColor: rohan.avatarColor },
        content:
          'Friendly reminder: You can post just text, just an image, or both here. Give it a try — signup takes 10 seconds!',
        imageUrl: '',
        likes: [
          { userId: aarav._id, username: aarav.username, likedAt: new Date(now - 240 * min) },
          { userId: meera._id, username: meera.username, likedAt: new Date(now - 230 * min) },
        ],
        comments: [
          {
            userId: priya._id,
            username: priya.username,
            avatarColor: priya.avatarColor,
            text: 'Tested both text-only and image posts — works great!',
            createdAt: new Date(now - 200 * min),
          },
        ],
        likesCount: 2,
        commentsCount: 1,
        createdAt: new Date(now - 300 * min),
      },
      {
        author: { userId: priya._id, username: priya.username, avatarColor: priya.avatarColor },
        content: '',
        imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80',
        likes: [
          { userId: aarav._id, username: aarav.username, likedAt: new Date(now - 400 * min) },
        ],
        comments: [],
        likesCount: 1,
        commentsCount: 0,
        createdAt: new Date(now - 420 * min),
      },
      {
        author: { userId: aarav._id, username: aarav.username, avatarColor: aarav.avatarColor },
        content:
          'Who else is deploying their MERN stack projects on Vercel + Render + MongoDB Atlas? Smooth free-tier combo for portfolio apps and hackathons.',
        imageUrl: '',
        likes: [
          { userId: rohan._id, username: rohan.username, likedAt: new Date(now - 500 * min) },
        ],
        comments: [],
        likesCount: 1,
        commentsCount: 0,
        createdAt: new Date(now - 540 * min),
      },
    ];

    await Post.insertMany(samplePosts);
    console.log(`Inserted ${samplePosts.length} sample posts.`);
    console.log('Demo login credentials: aarav@example.com / password123');
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
