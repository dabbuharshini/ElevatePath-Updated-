const mongoose = require('mongoose');

// Admin Schema
const adminSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// User Schema
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'user',
    enum: ['user', 'admin', 'moderator']
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// File Schema
const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  original_name: {
    type: String,
    required: true
  },
  file_path: {
    type: String,
    required: true
  },
  mime_type: {
    type: String,
    required: true
  },
  file_size: {
    type: Number,
    required: true
  },
  uploaded_by: {
    type: String,
    required: true
  },
  uploaded_at: {
    type: Date,
    default: Date.now
  }
});

// Form Submission Schema
const formSubmissionSchema = new mongoose.Schema({
  form_type: {
    type: String,
    required: true
  },
  form_data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  submitted_by: {
    type: String,
    required: true
  },
  submitted_at: {
    type: Date,
    default: Date.now
  }
});

// Content Schema
const contentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  type: {
    type: String,
    default: 'page',
    enum: ['page', 'article', 'news', 'announcement']
  },
  status: {
    type: String,
    default: 'published',
    enum: ['draft', 'published', 'archived']
  },
  created_by: {
    type: String,
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Create models
const Admin = mongoose.model('Admin', adminSchema);
const User = mongoose.model('User', userSchema);
const File = mongoose.model('File', fileSchema);
const FormSubmission = mongoose.model('FormSubmission', formSubmissionSchema);
const Content = mongoose.model('Content', contentSchema);

module.exports = {
  Admin,
  User,
  File,
  FormSubmission,
  Content
};
