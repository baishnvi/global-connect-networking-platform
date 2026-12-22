const Post = require('../models/Post');
const connectCloudinary = require('../config/cloudinary');
const fs = require('fs');

const { isCloudinaryConfigured } = connectCloudinary;

// Uploads to Cloudinary when configured; otherwise keeps the file on local
// disk and returns a servable /uploads/<file> URL.
const storeImage = async (file) => {
  if (!file) return '';
  if (isCloudinaryConfigured()) {
    try {
      const result = await connectCloudinary().uploader.upload(file.path, { resource_type: 'image' });
      fs.unlink(file.path, () => {});
      return result.secure_url || result.url;
    } catch (err) {
      console.error('Cloudinary upload failed:', err.message);
      fs.unlink(file.path, () => {});
      throw new Error('Image upload failed');
    }
  }
  return `/uploads/${file.filename}`;
};

exports.storeImage = storeImage;

exports.createPost = async (req, res) => {
  try {
    const content = String(req.body.content || '').trim();
    if (!content && !req.file) {
      return res.status(400).json({ message: 'Post content or an image is required' });
    }

    const image = await storeImage(req.file);

    const newPost = await Post.create({
      user: req.user._id,
      content: content.slice(0, 3000),
      image,
    });

    const populated = await newPost.populate('user', 'name profilePic');
    return res.status(201).json(populated);
  } catch (error) {
    console.error('Error creating post:', error);
    return res.status(500).json({ message: error.message || 'Could not create post' });
  }
};

exports.getFeed = async (req, res) => {
  try {
    const authorIds = [...(req.user.connections || []), req.user._id];
    const posts = await Post.find({ user: { $in: authorIds } })
      .populate('user', 'name profilePic')
      .populate('comments.user', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json(posts);
  } catch (error) {
    console.error('getFeed error:', error);
    return res.status(500).json({ message: 'Could not load feed' });
  }
};

exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const userId = String(req.user._id);
    // likes is an array of subdocuments ({ user }), not raw ObjectIds.
    const alreadyLiked = post.likes.some((like) => String(like.user) === userId);
    if (alreadyLiked) {
      post.likes = post.likes.filter((like) => String(like.user) !== userId);
    } else {
      post.likes.push({ user: req.user._id });
    }
    await post.save();
    await post.populate('user', 'name profilePic');
    await post.populate('comments.user', 'name profilePic');
    return res.json(post);
  } catch (error) {
    console.error('likePost error:', error);
    return res.status(500).json({ message: 'Could not update like' });
  }
};

exports.commentPost = async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ user: req.user._id, text: text.slice(0, 1000) });
    await post.save();
    await post.populate('user', 'name profilePic');
    await post.populate('comments.user', 'name profilePic');
    return res.status(201).json(post);
  } catch (error) {
    console.error('commentPost error:', error);
    return res.status(500).json({ message: 'Could not add comment' });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }
    await post.deleteOne();
    return res.json({ message: 'Post deleted' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not delete post' });
  }
};
