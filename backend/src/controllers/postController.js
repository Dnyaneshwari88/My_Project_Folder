const Post = require('../models/Post');
const User = require('../models/User');
const { storeImageFile, isValidImageUrl } = require('../middleware/upload');

const DEFAULT_PAGE_LIMIT = 8;
const MAX_PAGE_LIMIT = 30;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes a Mongoose post document/lean object for the frontend API response,
 * computing `isLiked` for the current viewer and guaranteeing accurate counts.
 */
function serializePost(postDoc, viewerUserId) {
  const post = postDoc.toObject ? postDoc.toObject() : { ...postDoc };
  const viewerIdStr = viewerUserId ? String(viewerUserId) : null;
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];

  return {
    id: String(post._id),
    author: {
      userId: String(post.author.userId),
      username: post.author.username,
      avatarColor: post.author.avatarColor || '#1A6BFF',
    },
    content: post.content || '',
    imageUrl: post.imageUrl || '',
    likes: likes.map((like) => ({
      userId: String(like.userId),
      username: like.username,
      avatarColor: like.avatarColor || '',
      likedAt: like.likedAt,
    })),
    comments: comments.map((comment) => ({
      id: String(comment._id),
      userId: String(comment.userId),
      username: comment.username,
      avatarColor: comment.avatarColor || '#1A6BFF',
      text: comment.text,
      createdAt: comment.createdAt,
    })),
    likesCount: likes.length,
    commentsCount: comments.length,
    isLiked: viewerIdStr ? likes.some((like) => String(like.userId) === viewerIdStr) : false,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

/**
 * GET /api/posts
 * Paginated public social feed supporting filtering, sorting, and search.
 * Query params: page, limit, sort (latest|popular), filter (all|images|mine|liked), q
 */
async function getPosts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      MAX_PAGE_LIMIT,
      Math.max(1, parseInt(req.query.limit, 10) || DEFAULT_PAGE_LIMIT)
    );
    const sort = req.query.sort === 'popular' ? 'popular' : 'latest';
    const filter = String(req.query.filter || 'all').toLowerCase();
    const search = String(req.query.q || '').trim();

    const query = {};

    if (filter === 'images') {
      query.imageUrl = { $ne: '' };
    } else if (filter === 'mine') {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Please log in to view your posts.',
        });
      }
      query['author.userId'] = req.user._id;
    } else if (filter === 'liked') {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Please log in to view your liked posts.',
        });
      }
      query['likes.userId'] = req.user._id;
    }

    if (search) {
      const safeRegex = new RegExp(escapeRegex(search), 'i');
      query.$or = [
        { content: safeRegex },
        { 'author.username': safeRegex },
        { 'comments.text': safeRegex },
      ];
    }

    const sortSpec = sort === 'popular' ? { likesCount: -1, createdAt: -1 } : { createdAt: -1 };
    const skip = (page - 1) * limit;

    // Fetch total count and paginated slice concurrently for efficiency
    const [totalPosts, rawPosts] = await Promise.all([
      Post.countDocuments(query),
      Post.find(query).sort(sortSpec).skip(skip).limit(limit).lean(),
    ]);

    // Batch-resolve avatar colors for any legacy likes missing `avatarColor`
    const missingLikeUserIds = new Set();
    for (const post of rawPosts) {
      for (const like of post.likes || []) {
        if (!like.avatarColor && like.userId) {
          missingLikeUserIds.add(String(like.userId));
        }
      }
    }
    const colorMap = new Map();
    if (missingLikeUserIds.size > 0) {
      const users = await User.find(
        { _id: { $in: Array.from(missingLikeUserIds) } },
        { avatarColor: 1 }
      ).lean();
      for (const u of users) {
        colorMap.set(String(u._id), u.avatarColor);
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalPosts / limit));
    const viewerId = req.user ? req.user._id : null;

    res.json({
      success: true,
      posts: rawPosts.map((post) => {
        const serialized = serializePost(post, viewerId);
        if (colorMap.size > 0) {
          serialized.likes = serialized.likes.map((like) => ({
            ...like,
            avatarColor: like.avatarColor || colorMap.get(like.userId) || '',
          }));
        }
        return serialized;
      }),
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/posts/stats
 * Lightweight community statistics aggregated strictly from `users` and `posts`.
 */
async function getCommunityStats(_req, res, next) {
  try {
    const [totalUsers, postAgg, recentUsers] = await Promise.all([
      User.countDocuments(),
      Post.aggregate([
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalLikes: { $sum: '$likesCount' },
            totalComments: { $sum: '$commentsCount' },
          },
        },
      ]),
      User.find({}, { username: 1, avatarColor: 1, createdAt: 1 })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const stats = postAgg[0] || {
      totalPosts: 0,
      totalLikes: 0,
      totalComments: 0,
    };

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalPosts: stats.totalPosts,
        totalLikes: stats.totalLikes,
        totalComments: stats.totalComments,
      },
      recentMembers: recentUsers.map((u) => ({
        id: String(u._id),
        username: u.username,
        avatarColor: u.avatarColor || '#1A6BFF',
        createdAt: u.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/posts/:id
 * Returns a single post by ID.
 */
async function getPostById(req, res, next) {
  try {
    const post = await Post.findById(req.params.id).lean();
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    res.json({
      success: true,
      post: serializePost(post, req.user ? req.user._id : null),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts
 * Creates a new post containing text, an image (file upload or URL), or both.
 */
async function createPost(req, res, next) {
  try {
    const content = String(req.body.content || '').trim();
    let imageUrl = String(req.body.imageUrl || '').trim();

    if (req.file) {
      imageUrl = await storeImageFile(req.file);
    } else if (imageUrl && !isValidImageUrl(imageUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid image URL (http/https) or upload an image file.',
      });
    }

    if (!content && !imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please write something or attach an image to create a post.',
      });
    }

    const post = await Post.create({
      author: {
        userId: req.user._id,
        username: req.user.username,
        avatarColor: req.user.avatarColor,
      },
      content,
      imageUrl,
    });

    res.status(201).json({
      success: true,
      message: 'Post published!',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/posts/:id
 * Deletes a post (only the post owner can delete it).
 */
async function deletePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (String(post.author.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own posts.',
      });
    }

    await post.deleteOne();

    res.json({
      success: true,
      message: 'Post deleted.',
      postId: String(post._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts/:id/like
 * Toggles the current user's like on a post and saves/removes their username in `post.likes`.
 */
async function toggleLike(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const userIdStr = String(req.user._id);
    const existingIndex = post.likes.findIndex((like) => String(like.userId) === userIdStr);

    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({
        userId: req.user._id,
        username: req.user.username,
        avatarColor: req.user.avatarColor,
        likedAt: new Date(),
      });
    }

    post.likesCount = post.likes.length;
    await post.save();

    res.json({
      success: true,
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts/:id/comments
 * Adds a new comment (saving commenter's username) to `post.comments`.
 */
async function addComment(req, res, next) {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot be empty.',
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    post.comments.push({
      userId: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      text,
      createdAt: new Date(),
    });
    post.commentsCount = post.comments.length;

    await post.save();

    res.status(201).json({
      success: true,
      message: 'Comment added!',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/posts/:id/comments/:commentId
 * Deletes a comment (allowed for the comment author or the post owner).
 */
async function deleteComment(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.',
      });
    }

    const currentUserId = String(req.user._id);
    const isCommentOwner = String(comment.userId) === currentUserId;
    const isPostOwner = String(post.author.userId) === currentUserId;

    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this comment.',
      });
    }

    comment.deleteOne();
    post.commentsCount = post.comments.length;
    await post.save();

    res.json({
      success: true,
      message: 'Comment removed.',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPosts,
  getCommunityStats,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
};
