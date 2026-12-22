const express = require('express');
const protect = require('../middleware/authMiddleware');
const {
  getMe,
  updateProfile,
  getUserProfile,
  listUsers,
  sendConnectionRequest,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
  getConnections,
  getPendingRequests,
  toggleBookmark,
  getBookmarks,
  addEducation,
  deleteEducation,
  addExperience,
  deleteExperience,
} = require('../controllers/userController');

const router = express.Router();

// Static paths must be registered before `/:id`
router.get('/me', protect, getMe);
router.put('/update', protect, updateProfile);
router.put('/me', protect, updateProfile);

router.get('/', protect, listUsers);

router.get('/connections', protect, getConnections);
router.delete('/connections/:id', protect, removeConnection);
router.get('/requests', protect, getPendingRequests);

router.get('/bookmarks', protect, getBookmarks);
router.post('/bookmarks/:id', protect, toggleBookmark);

router.post('/connect/:id', protect, sendConnectionRequest);
router.post('/accept/:id', protect, acceptConnectionRequest);
router.post('/reject/:id', protect, rejectConnectionRequest);

router.post('/education', protect, addEducation);
router.delete('/education/:eduId', protect, deleteEducation);
router.post('/experience', protect, addExperience);
router.delete('/experience/:expId', protect, deleteExperience);

router.get('/:id', protect, getUserProfile);

module.exports = router;
