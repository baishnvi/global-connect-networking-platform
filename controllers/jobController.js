const Job = require('../models/Job');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseSkills = (skills) => {
  if (Array.isArray(skills)) return skills.map((s) => String(s).trim()).filter(Boolean);
  if (typeof skills === 'string') return skills.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

// Create a new job
exports.createJob = async (req, res) => {
  try {
    const { title, description, location } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Job title is required' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Job description is required' });
    }

    const job = await Job.create({
      title: String(title).trim().slice(0, 150),
      description: String(description).trim().slice(0, 5000),
      skills: parseSkills(req.body.skills),
      location: location ? String(location).trim().slice(0, 150) : '',
      postedBy: req.user._id,
    });

    return res.status(201).json(job);
  } catch (err) {
    console.error('createJob error:', err);
    return res.status(500).json({ error: 'Could not create job' });
  }
};

// Get all jobs (with optional filters)
exports.getJobs = async (req, res) => {
  try {
    const { search, location, skills, status } = req.query;
    const query = {};

    if (search && String(search).trim()) {
      query.title = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
    }
    if (location && String(location).trim()) {
      query.location = { $regex: escapeRegex(String(location).trim()), $options: 'i' };
    }
    if (skills && String(skills).trim()) {
      const list = String(skills).split(',').map((s) => s.trim()).filter(Boolean);
      query.skills = { $in: list.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')) };
    }
    if (status === 'open' || status === 'closed') {
      query.status = status;
    }

    const jobs = await Job.find(query).populate('postedBy', 'name email profilePic').sort({ createdAt: -1 }).limit(200);
    return res.json(jobs);
  } catch (err) {
    console.error('getJobs error:', err);
    return res.status(500).json({ error: 'Could not load jobs' });
  }
};

// Apply for a job
exports.applyJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (job.status === 'closed') return res.status(400).json({ error: 'This job is closed' });

    if (job.applicants.some((id) => String(id) === String(req.user._id))) {
      return res.status(400).json({ error: 'Already applied' });
    }
    if (job.postedBy && String(job.postedBy) === String(req.user._id)) {
      return res.status(400).json({ error: "You can't apply to your own job" });
    }

    job.applicants.push(req.user._id);
    await job.save();
    return res.status(200).json({ message: 'Applied successfully' });
  } catch (err) {
    console.error('applyJob error:', err);
    return res.status(500).json({ error: 'Could not apply for job' });
  }
};

// Save (bookmark) a job
exports.saveJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    if (job.savedBy.some((id) => String(id) === String(req.user._id))) {
      return res.status(400).json({ error: 'Already saved' });
    }

    job.savedBy.push(req.user._id);
    await job.save();
    return res.json({ message: 'Job saved successfully' });
  } catch (err) {
    console.error('saveJob error:', err);
    return res.status(500).json({ error: 'Could not save job' });
  }
};

// Unsave a job
exports.unsaveJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    job.savedBy = job.savedBy.filter((id) => String(id) !== String(req.user._id));
    await job.save();
    return res.json({ message: 'Job removed from saved list' });
  } catch (err) {
    return res.status(500).json({ error: 'Could not update saved job' });
  }
};

// Close a job
exports.closeJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    if (String(job.postedBy) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    job.status = 'closed';
    await job.save();
    return res.json({ message: 'Job closed successfully' });
  } catch (err) {
    return res.status(500).json({ error: 'Could not close job' });
  }
};
