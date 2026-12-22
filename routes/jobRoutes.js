const express = require('express');
const router = express.Router();
const {
  createJob,
  getJobs,
  applyJob,
  saveJob,
  unsaveJob,
  closeJob,
} = require('../controllers/jobController');
const protect = require('../middleware/authMiddleware');

router.post('/', protect, createJob);
router.get('/', getJobs);
router.post('/:id/apply', protect, applyJob);
router.post('/:id/save', protect, saveJob);
router.delete('/:id/save', protect, unsaveJob);
router.put('/:id/close', protect, closeJob);

module.exports = router;
