const mongoose = require('mongoose');

/**
 * Embedded sub-schema for each Like.
 * Stores both userId (to prevent duplicates) and username (as required by assignment).
 */
const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '',
    },
    likedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/**
 * Embedded sub-schema for each Comment.
 * Stores commenter's userId, username, avatarColor, text, and timestamp.
 */
const commentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  username: {
    type: String,
    required: true,
    trim: true,
  },
  avatarColor: {
    type: String,
    default: '#1A6BFF',
  },
  text: {
    type: String,
    required: [true, 'Comment text cannot be empty'],
    trim: true,
    maxlength: [500, 'Comment cannot exceed 500 characters'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

/**
 * Post Schema — stored in the `posts` MongoDB collection.
 * (Collection 2 of 2 allowed collections.)
 *
 * Embedding `likes` and `comments` keeps the entire database strictly within
 * two collections (`users` and `posts`) while keeping feed reads fast.
 */
const postSchema = new mongoose.Schema(
  {
    author: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
      },
      username: {
        type: String,
        required: true,
        trim: true,
      },
      avatarColor: {
        type: String,
        default: '#1A6BFF',
      },
    },
    content: {
      type: String,
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
      default: '',
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    likes: {
      type: [likeSchema],
      default: [],
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'posts',
    timestamps: true,
  }
);

// Indexes for fast feed sorting and filtering
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ 'likes.userId': 1 });

// Enforce that at least one of content or imageUrl is present
postSchema.pre('validate', function (next) {
  const hasContent = typeof this.content === 'string' && this.content.trim().length > 0;
  const hasImage = typeof this.imageUrl === 'string' && this.imageUrl.trim().length > 0;

  if (!hasContent && !hasImage) {
    this.invalidate('content', 'A post must contain text, an image, or both.');
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
