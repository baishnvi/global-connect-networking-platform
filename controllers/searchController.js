const User = require('../models/User');
const Job = require('../models/Job');
const Post = require('../models/Post');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/search?query=&skills=&location=
exports.globalSearch = async (req, res) => {
  try {
    const { query, skills, location } = req.query;

    const userQuery = { _id: { $ne: req.user?._id } };
    const jobQuery = { status: 'open' };
    const postQuery = {};

    if (query && String(query).trim()) {
      const rx = new RegExp(escapeRegex(String(query).trim()), 'i');
      userQuery.$or = [{ name: rx }, { bio: rx }, { company: rx }, { skills: rx }];
      jobQuery.title = rx;
      postQuery.content = rx;
    }

    if (skills && String(skills).trim()) {
      const skillArray = String(skills).split(',').map((s) => s.trim()).filter(Boolean);
      userQuery.skills = { $in: skillArray.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')) };
      jobQuery.skills = { $in: skillArray.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')) };
    }

    if (location && String(location).trim()) {
      const rx = new RegExp(escapeRegex(String(location).trim()), 'i');
      userQuery.location = rx;
      jobQuery.location = rx;
    }

    const [users, jobs, posts] = await Promise.all([
      // Never return password hashes (the original query leaked them).
      User.find(userQuery).select('name bio skills location company profilePic connections').limit(30),
      Job.find(jobQuery).populate('postedBy', 'name profilePic').limit(30),
      Post.find(postQuery).populate('user', 'name profilePic').sort({ createdAt: -1 }).limit(30),
    ]);

    return res.json({ users, jobs, posts });
  } catch (err) {
    console.error('globalSearch error:', err);
    return res.status(500).json({ error: 'Search failed' });
  }
};
