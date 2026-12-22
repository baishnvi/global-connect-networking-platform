const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    school: { type: String, trim: true, required: true },
    degree: { type: String, trim: true },
    fieldOfStudy: { type: String, trim: true },
    startDate: Date,
    endDate: Date,
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, required: true },
    position: { type: String, trim: true },
    startDate: Date,
    endDate: Date,
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // Never returned by default queries; login explicitly selects it.
    password: { type: String, required: [true, 'Password is required'], select: false },
    bio: { type: String, default: '', trim: true, maxlength: 500 },
    skills: { type: [String], default: [] },
    location: { type: String, default: '', trim: true, maxlength: 120 },
    company: { type: String, default: '', trim: true, maxlength: 120 },
    profilePic: { type: String, default: '' },
    connections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    pendingRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    sentRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    education: [educationSchema],
    experience: [experienceSchema],
  },
  { timestamps: true }
);

// Defense in depth: password hash must never leave the API.
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

userSchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
