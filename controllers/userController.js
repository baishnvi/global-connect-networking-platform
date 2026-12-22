const User = require('../models/User');
const mongoose = require('mongoose');

const PUBLIC_FIELDS = 'name email bio skills location company profilePic connections pendingRequests sentRequests bookmarks education experience createdAt updatedAt';
const LIST_FIELDS = 'name bio skills location company profilePic connections';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));

const sanitizeSkills = (skills) => {
  let list = skills;
  if (typeof skills === 'string') {
    list = skills.split(',');
  }
  if (!Array.isArray(list)) return [];
  const cleaned = list
    .map((s) => String(s).trim())
    .filter(Boolean)
    .map((s) => s.slice(0, 40));
  return [...new Set(cleaned.map((s) => s.toLowerCase()))].slice(0, 30);
};

const publicUser = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.__v;
  return obj;
};

// GET /api/users/me
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select(PUBLIC_FIELDS);
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json(user);
};

// PUT /api/users/update
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Whitelist editable fields so clients cannot overwrite password,
    // connections, bookmarks, _id, etc.
    const { name, bio, location, company, profilePic, skills } = req.body;

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters' });
      user.name = trimmed.slice(0, 80);
    }
    if (bio !== undefined) user.bio = String(bio).slice(0, 500);
    if (location !== undefined) user.location = String(location).slice(0, 120);
    if (company !== undefined) user.company = String(company).slice(0, 120);
    if (profilePic !== undefined) {
      const pic = String(profilePic).trim();
      if (pic && !/^(https?:\/\/|data:image\/)/i.test(pic)) {
        return res.status(400).json({ message: 'Profile picture must be a valid image URL' });
      }
      user.profilePic = pic.slice(0, 2000);
    }
    if (skills !== undefined) user.skills = sanitizeSkills(skills);

    await user.save();
    return res.json(publicUser(user));
  } catch (error) {
    console.error('updateProfile error:', error);
    return res.status(500).json({ message: 'Could not update profile' });
  }
};

// GET /api/users/:id
exports.getUserProfile = async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });

    const user = await User.findById(req.params.id).select(PUBLIC_FIELDS);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const viewer = req.user;
    const targetId = String(user._id);
    const isSelf = String(viewer._id) === targetId;
    const connected = viewer.connections.some((id) => String(id) === targetId);
    const requestSent = (viewer.sentRequests || []).some((id) => String(id) === targetId);
    const requestReceived = (viewer.pendingRequests || []).some((id) => String(id) === targetId);
    const bookmarked = (viewer.bookmarks || []).some((id) => String(id) === targetId);

    return res.json({
      ...publicUser(user),
      relationship: { isSelf, connected, requestSent, requestReceived, bookmarked },
    });
  } catch (error) {
    console.error('getUserProfile error:', error);
    return res.status(500).json({ message: 'Could not load profile' });
  }
};

// GET /api/users?search=&skill=&location=&page=&limit=
exports.listUsers = async (req, res) => {
  try {
    const { search, skill, location } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const query = { _id: { $ne: req.user._id } };

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [{ name: rx }, { bio: rx }, { company: rx }, { skills: rx }, { location: rx }];
    }
    if (skill && String(skill).trim()) {
      query.skills = { $in: [new RegExp(`^${escapeRegex(String(skill).trim())}$`, 'i')] };
    }
    if (location && String(location).trim()) {
      query.location = new RegExp(escapeRegex(String(location).trim()), 'i');
    }

    const [users, total] = await Promise.all([
      User.find(query).select(LIST_FIELDS).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(query),
    ]);

    const viewer = req.user;
    const connectionSet = new Set((viewer.connections || []).map(String));
    const sentSet = new Set((viewer.sentRequests || []).map(String));
    const pendingSet = new Set((viewer.pendingRequests || []).map(String));
    const bookmarkSet = new Set((viewer.bookmarks || []).map(String));

    const results = users.map((u) => {
      const id = String(u._id);
      return {
        ...publicUser(u),
        relationship: {
          connected: connectionSet.has(id),
          requestSent: sentSet.has(id),
          requestReceived: pendingSet.has(id),
          bookmarked: bookmarkSet.has(id),
        },
      };
    });

    return res.json({ users: results, page, limit, total, hasMore: page * limit < total });
  } catch (error) {
    console.error('listUsers error:', error);
    return res.status(500).json({ message: 'Could not load users' });
  }
};

// POST /api/users/connect/:id
exports.sendConnectionRequest = async (req, res) => {
  try {
    const targetId = String(req.params.id);
    if (!isId(targetId)) return res.status(400).json({ message: 'Invalid user id' });
    if (targetId === String(req.user._id)) return res.status(400).json({ message: 'You cannot connect with yourself' });

    const [me, target] = await Promise.all([User.findById(req.user._id), User.findById(targetId)]);
    if (!target) return res.status(404).json({ message: 'User not found' });

    if (me.connections.some((id) => String(id) === targetId)) {
      return res.status(400).json({ message: 'You are already connected' });
    }
    if ((me.sentRequests || []).some((id) => String(id) === targetId)) {
      return res.status(400).json({ message: 'Request already sent' });
    }

    // If the other user already sent us a request, accept it directly.
    if ((me.pendingRequests || []).some((id) => String(id) === targetId)) {
      me.pendingRequests = me.pendingRequests.filter((id) => String(id) !== targetId);
      me.connections.push(target._id);
      target.pendingRequests = target.pendingRequests.filter((id) => String(id) !== String(me._id));
      if (!target.connections.some((id) => String(id) === String(me._id))) {
        target.connections.push(me._id);
      }
      await Promise.all([me.save(), target.save()]);
      return res.json({ message: 'Connection request accepted', status: 'connected' });
    }

    target.pendingRequests.push(me._id);
    me.sentRequests = me.sentRequests || [];
    me.sentRequests.push(target._id);
    await Promise.all([me.save(), target.save()]);

    return res.json({ message: 'Connection request sent', status: 'requested' });
  } catch (error) {
    console.error('sendConnectionRequest error:', error);
    return res.status(500).json({ message: 'Could not send connection request' });
  }
};

// POST /api/users/accept/:id
exports.acceptConnectionRequest = async (req, res) => {
  try {
    const requesterId = String(req.params.id);
    if (!isId(requesterId)) return res.status(400).json({ message: 'Invalid user id' });

    const user = await User.findById(req.user._id);
    if (!user.pendingRequests.some((id) => String(id) === requesterId)) {
      return res.status(400).json({ message: 'No such request' });
    }

    const requester = await User.findById(requesterId);
    if (!requester) return res.status(404).json({ message: 'User not found' });

    user.pendingRequests = user.pendingRequests.filter((id) => String(id) !== requesterId);
    if (!user.connections.some((id) => String(id) === requesterId)) user.connections.push(requester._id);

    requester.sentRequests = (requester.sentRequests || []).filter((id) => String(id) !== String(user._id));
    if (!requester.connections.some((id) => String(id) === String(user._id))) requester.connections.push(user._id);

    await Promise.all([user.save(), requester.save()]);
    return res.json({ message: 'Connection request accepted' });
  } catch (error) {
    console.error('acceptConnectionRequest error:', error);
    return res.status(500).json({ message: 'Could not accept connection request' });
  }
};

// POST /api/users/reject/:id
exports.rejectConnectionRequest = async (req, res) => {
  try {
    const requesterId = String(req.params.id);
    const user = await User.findById(req.user._id);
    if (!user.pendingRequests.some((id) => String(id) === requesterId)) {
      return res.status(400).json({ message: 'No such request' });
    }
    user.pendingRequests = user.pendingRequests.filter((id) => String(id) !== requesterId);
    await user.save();
    await User.updateOne({ _id: requesterId }, { $pull: { sentRequests: user._id } });
    return res.json({ message: 'Connection request rejected' });
  } catch (error) {
    console.error('rejectConnectionRequest error:', error);
    return res.status(500).json({ message: 'Could not reject connection request' });
  }
};

// DELETE /api/users/connections/:id
exports.removeConnection = async (req, res) => {
  try {
    const otherId = String(req.params.id);
    const me = await User.findById(req.user._id);
    if (!me.connections.some((id) => String(id) === otherId)) {
      return res.status(400).json({ message: 'Not connected to this user' });
    }
    me.connections = me.connections.filter((id) => String(id) !== otherId);
    await me.save();
    await User.updateOne({ _id: otherId }, { $pull: { connections: me._id } });
    return res.json({ message: 'Connection removed' });
  } catch (error) {
    console.error('removeConnection error:', error);
    return res.status(500).json({ message: 'Could not remove connection' });
  }
};

// GET /api/users/requests  (incoming connection requests, populated)
exports.getPendingRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('pendingRequests', LIST_FIELDS);
    return res.json({ requests: user.pendingRequests || [] });
  } catch (error) {
    console.error('getPendingRequests error:', error);
    return res.status(500).json({ message: 'Could not load connection requests' });
  }
};

// GET /api/users/connections
exports.getConnections = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('connections', LIST_FIELDS);
    return res.json({ connections: user.connections || [] });
  } catch (error) {
    console.error('getConnections error:', error);
    return res.status(500).json({ message: 'Could not load connections' });
  }
};

// POST /api/users/bookmarks/:id  (toggles bookmark)
exports.toggleBookmark = async (req, res) => {
  try {
    const targetId = String(req.params.id);
    if (!isId(targetId)) return res.status(400).json({ message: 'Invalid user id' });
    if (targetId === String(req.user._id)) return res.status(400).json({ message: 'You cannot bookmark yourself' });

    const target = await User.findById(targetId).select('_id');
    if (!target) return res.status(404).json({ message: 'User not found' });

    const me = await User.findById(req.user._id);
    me.bookmarks = me.bookmarks || [];
    const exists = me.bookmarks.some((id) => String(id) === targetId);
    if (exists) {
      me.bookmarks = me.bookmarks.filter((id) => String(id) !== targetId);
    } else {
      me.bookmarks.push(target._id);
    }
    await me.save();

    return res.json({
      bookmarked: !exists,
      message: exists ? 'Removed from saved profiles' : 'Profile saved',
    });
  } catch (error) {
    console.error('toggleBookmark error:', error);
    return res.status(500).json({ message: 'Could not update bookmark' });
  }
};

// GET /api/users/bookmarks
exports.getBookmarks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('bookmarks', LIST_FIELDS);
    return res.json({ bookmarks: user.bookmarks || [] });
  } catch (error) {
    console.error('getBookmarks error:', error);
    return res.status(500).json({ message: 'Could not load saved profiles' });
  }
};

const parseDate = (value) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

// POST /api/users/education
exports.addEducation = async (req, res) => {
  try {
    const { school, degree, fieldOfStudy, startDate, endDate, description } = req.body;
    if (!school || !String(school).trim()) {
      return res.status(400).json({ message: 'School is required' });
    }
    const user = await User.findById(req.user._id);
    user.education.push({
      school: String(school).trim(),
      degree: degree ? String(degree).trim() : '',
      fieldOfStudy: fieldOfStudy ? String(fieldOfStudy).trim() : '',
      startDate: parseDate(startDate),
      endDate: parseDate(endDate),
      description: description ? String(description).trim() : '',
    });
    await user.save();
    return res.status(201).json(publicUser(user));
  } catch (error) {
    console.error('addEducation error:', error);
    return res.status(500).json({ message: 'Could not add education' });
  }
};

// DELETE /api/users/education/:eduId
exports.deleteEducation = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.education = user.education.filter((e) => String(e._id) !== String(req.params.eduId));
    await user.save();
    return res.json(publicUser(user));
  } catch (error) {
    return res.status(500).json({ message: 'Could not delete education' });
  }
};

// POST /api/users/experience
exports.addExperience = async (req, res) => {
  try {
    const { company, position, startDate, endDate, description } = req.body;
    if (!company || !String(company).trim()) {
      return res.status(400).json({ message: 'Company is required' });
    }
    const user = await User.findById(req.user._id);
    user.experience.push({
      company: String(company).trim(),
      position: position ? String(position).trim() : '',
      startDate: parseDate(startDate),
      endDate: parseDate(endDate),
      description: description ? String(description).trim() : '',
    });
    await user.save();
    return res.status(201).json(publicUser(user));
  } catch (error) {
    console.error('addExperience error:', error);
    return res.status(500).json({ message: 'Could not add experience' });
  }
};

// DELETE /api/users/experience/:expId
exports.deleteExperience = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.experience = user.experience.filter((e) => String(e._id) !== String(req.params.expId));
    await user.save();
    return res.json(publicUser(user));
  } catch (error) {
    return res.status(500).json({ message: 'Could not delete experience' });
  }
};

exports.sanitizeSkills = sanitizeSkills;
