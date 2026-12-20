const User = require('../models/User');
const { signToken } = require('../middleware/auth');

/**
 * POST /api/auth/signup
 * Creates a new user account in the `users` collection and returns a JWT.
 */
async function signup(req, res, next) {
  try {
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const bio = String(req.body.bio || '').trim();

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email, and password are all required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // Check for existing email or username (case-insensitive username check)
    const existingUser = await User.findOne({
      $or: [
        { email },
        { username: new RegExp(`^${username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      ],
    });

    if (existingUser) {
      const conflictField = existingUser.email === email ? 'email' : 'username';
      return res.status(409).json({
        success: false,
        message:
          conflictField === 'email'
            ? 'An account with this email already exists.'
            : 'This username is already taken. Please pick another one.',
      });
    }

    const user = await User.create({ username, email, password, bio });
    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an existing user using email and password and returns a JWT.
 */
async function login(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id);

    res.json({
      success: true,
      message: `Welcome back, ${user.username}!`,
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user.toPublicJSON(),
  });
}

module.exports = {
  signup,
  login,
  getMe,
};
