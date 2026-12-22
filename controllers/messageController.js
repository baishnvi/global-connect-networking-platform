const Message = require('../models/Message');
const User = require('../models/User');
const connectCloudinary = require('../config/cloudinary');
const { getReceiverSocketId, io } = require('../config/socket');
const mongoose = require('mongoose');

const { isCloudinaryConfigured } = connectCloudinary;

const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ''));

// Get all users (excluding the logged-in user) for the messaging sidebar
exports.getUserForMessaging = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('name profilePic company location')
      .sort({ name: 1 })
      .limit(200);
    return res.status(200).json(users);
  } catch (error) {
    console.error('Error in getUserForMessaging:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

// Send a message between two users
exports.sendMessage = async (req, res) => {
  try {
    const { receiver, message } = req.body;
    if (!isId(receiver)) return res.status(400).json({ message: 'Invalid recipient' });
    if (String(receiver) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot message yourself' });
    }

    const text = String(message || '').trim();
    if (!text && !req.file) {
      return res.status(400).json({ message: 'Message or image is required' });
    }

    const recipient = await User.findById(receiver).select('_id');
    if (!recipient) return res.status(404).json({ message: 'Recipient not found' });

    let image = '';
    if (req.file) {
      if (isCloudinaryConfigured()) {
        const uploaded = await connectCloudinary().uploader.upload(req.file.path, { resource_type: 'image' });
        image = uploaded.secure_url || uploaded.url || '';
        require('fs').unlink(req.file.path, () => {});
      } else {
        image = `/uploads/${req.file.filename}`;
      }
    }

    const newMsg = await Message.create({
      sender: req.user._id,
      receiver,
      message: text.slice(0, 2000),
      image,
    });

    const receiverSocketId = getReceiverSocketId(receiver);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('newMessage', newMsg);
    }

    return res.status(201).json(newMsg);
  } catch (error) {
    console.error('Error sending message:', error);
    return res.status(500).json({ message: 'Could not send message' });
  }
};

// Get messages between the logged-in user and another user
exports.getMessages = async (req, res) => {
  try {
    const otherUserId = req.params.userId;
    if (!isId(otherUserId)) return res.status(400).json({ message: 'Invalid user id' });

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: otherUserId },
        { sender: otherUserId, receiver: req.user._id },
      ],
    }).sort({ createdAt: 1 }).limit(500);

    // Mark messages sent by the other user as seen.
    await Message.updateMany({ sender: otherUserId, receiver: req.user._id, seen: false }, { $set: { seen: true } });

    return res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return res.status(500).json({ message: 'Could not load messages' });
  }
};

// Recent conversations (latest message per partner)
exports.getConversations = async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    }).sort({ createdAt: -1 }).limit(300);

    const seen = new Set();
    const conversations = [];
    for (const msg of messages) {
      const partnerId = String(msg.sender) === String(req.user._id) ? String(msg.receiver) : String(msg.sender);
      if (seen.has(partnerId)) continue;
      seen.add(partnerId);
      conversations.push({ partnerId, lastMessage: msg });
    }

    const partnerIds = conversations.map((c) => c.partnerId);
    const users = await User.find({ _id: { $in: partnerIds } }).select('name profilePic company location');
    const userMap = new Map(users.map((u) => [String(u._id), u]));

    return res.json(
      conversations
        .filter((c) => userMap.has(c.partnerId))
        .map((c) => ({ user: userMap.get(c.partnerId), lastMessage: c.lastMessage }))
    );
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return res.status(500).json({ message: 'Could not load conversations' });
  }
};
