const express = require('express');
const bcrypt = require('bcrypt');
const session = require('express-session');
const bodyParser = require('body-parser');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { connectDB } = require('./mongodb_config');
const { Admin, User, File, FormSubmission, Content } = require('./models');

const app = express();
const port = 3001;

// Middleware
app.use(cors({
  origin: 'http://localhost:5500',
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
  secret: 'elevatepathsecret2024',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// File upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = './uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Connect to MongoDB Atlas
connectDB();

// Check and create admin user
async function checkAndCreateAdmin() {
  try {
    const existingAdmin = await Admin.findOne({ username: 'harshini' });
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('dabbu', 10);
      const newAdmin = new Admin({
        username: 'harshini',
        password: hashedPassword,
        email: 'admin@elevatepath.com'
      });
      
      await newAdmin.save();
      console.log('Admin user created: harshini/dabbu');
    } else {
      console.log('Admin user already exists.');
    }
  } catch (error) {
    console.error('Error checking/creating admin user:', error);
  }
}

// Initialize admin user after MongoDB connection
setTimeout(checkAndCreateAdmin, 2000);

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session.admin) {
    next();
  } else {
    res.status(401).json({ message: 'Unauthorized' });
  }
};

// Routes

// Admin login
app.post('/admin/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  
  try {
    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isMatch = await bcrypt.compare(password, admin.password);
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    req.session.admin = {
      id: admin._id,
      username: admin.username,
      email: admin.email
    };
    
    res.json({ 
      message: 'Login successful',
      admin: {
        username: admin.username,
        email: admin.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Database error' });
  }
});

// Admin logout
app.post('/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logout successful' });
});

// Get admin profile
app.get('/admin/profile', requireAuth, (req, res) => {
  res.json({ admin: req.session.admin });
});

// Dashboard statistics
app.get('/admin/dashboard/stats', requireAuth, async (req, res) => {
  try {
    const [totalUsers, totalFiles, totalSubmissions] = await Promise.all([
      User.countDocuments(),
      File.countDocuments(),
      FormSubmission.countDocuments()
    ]);
    
    res.json({
      totalUsers,
      totalFiles,
      totalSubmissions,
      lastLogin: req.session.admin.lastLogin || new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    res.status(500).json({ message: 'Error getting dashboard statistics' });
  }
});

// User management
app.get('/admin/users', requireAuth, async (req, res) => {
  try {
    const users = await User.find().sort({ created_at: -1 });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

app.post('/admin/users', requireAuth, async (req, res) => {
  const { username, email, password, role } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Username, email, and password are required' });
  }
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: role || 'user'
    });
    
    const savedUser = await newUser.save();
    res.json({ message: 'User created successfully', userId: savedUser._id });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Error creating user', error: error.message });
  }
});

app.delete('/admin/users/:id', requireAuth, async (req, res) => {
  const userId = req.params.id;
  
  try {
    const result = await User.findByIdAndDelete(userId);
    
    if (!result) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
});

// File management
app.get('/admin/files', requireAuth, async (req, res) => {
  try {
    const files = await File.find().sort({ uploaded_at: -1 });
    res.json(files);
  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({ message: 'Error fetching files' });
  }
});

app.post('/admin/files/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  
  const { originalname, filename, mimetype, size } = req.file;
  const filePath = `/uploads/${filename}`;
  
  try {
    const newFile = new File({
      filename,
      original_name: originalname,
      file_path: filePath,
      mime_type: mimetype,
      file_size: size,
      uploaded_by: req.session.admin.username
    });
    
    const savedFile = await newFile.save();
    res.json({ 
      message: 'File uploaded successfully',
      file: {
        id: savedFile._id,
        filename,
        originalName: originalname,
        filePath,
        mimeType: mimetype,
        fileSize: size
      }
    });
  } catch (error) {
    console.error('Error saving file info:', error);
    res.status(500).json({ message: 'Error saving file info' });
  }
});

app.delete('/admin/files/:id', requireAuth, async (req, res) => {
  const fileId = req.params.id;
  
  try {
    const file = await File.findById(fileId);
    
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }
    
    // Delete from database
    await File.findByIdAndDelete(fileId);
    
    // Delete physical file
    const filePath = path.join(__dirname, file.file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ message: 'Error deleting file' });
  }
});

// Form submissions
app.get('/admin/submissions', requireAuth, async (req, res) => {
  try {
    const submissions = await FormSubmission.find().sort({ submitted_at: -1 });
    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ message: 'Error fetching submissions' });
  }
});

// Content management
app.get('/admin/content', requireAuth, async (req, res) => {
  try {
    const content = await Content.find().sort({ updated_at: -1 });
    res.json(content);
  } catch (error) {
    console.error('Error fetching content:', error);
    res.status(500).json({ message: 'Error fetching content' });
  }
});

app.post('/admin/content', requireAuth, async (req, res) => {
  const { title, content, type, status } = req.body;
  
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }
  
  try {
    const newContent = new Content({
      title,
      content,
      type: type || 'page',
      status: status || 'published',
      created_by: req.session.admin.username
    });
    
    const savedContent = await newContent.save();
    res.json({ message: 'Content created successfully', contentId: savedContent._id });
  } catch (error) {
    console.error('Error creating content:', error);
    res.status(500).json({ message: 'Error creating content' });
  }
});

app.put('/admin/content/:id', requireAuth, async (req, res) => {
  const contentId = req.params.id;
  const { title, content, type, status } = req.body;
  
  try {
    const updatedContent = await Content.findByIdAndUpdate(
      contentId,
      {
        title,
        content,
        type,
        status,
        updated_at: new Date()
      },
      { new: true }
    );
    
    if (!updatedContent) {
      return res.status(404).json({ message: 'Content not found' });
    }
    
    res.json({ message: 'Content updated successfully' });
  } catch (error) {
    console.error('Error updating content:', error);
    res.status(500).json({ message: 'Error updating content' });
  }
});

// Analytics
app.get('/admin/analytics', requireAuth, async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const [recentUsers, recentFiles, recentSubmissions] = await Promise.all([
      User.find({ created_at: { $gte: sevenDaysAgo } }).select('username created_at').limit(10),
      File.find({ uploaded_at: { $gte: sevenDaysAgo } }).select('original_name uploaded_at').limit(10),
      FormSubmission.find({ submitted_at: { $gte: sevenDaysAgo } }).select('form_type submitted_at').limit(10)
    ]);
    
    // Combine and format the results
    const activities = [
      ...recentUsers.map(user => ({ type: 'user', name: user.username, date: user.created_at })),
      ...recentFiles.map(file => ({ type: 'file', name: file.original_name, date: file.uploaded_at })),
      ...recentSubmissions.map(sub => ({ type: 'submission', name: sub.form_type, date: sub.submitted_at }))
    ];
    
    // Sort by date descending and limit to 20
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    activities.splice(20);
    
    res.json(activities);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ message: 'Error fetching analytics' });
  }
});

// Check session status
app.get('/admin/check-session', (req, res) => {
  if (req.session.admin) {
    res.json({ 
      authenticated: true, 
      admin: req.session.admin 
    });
  } else {
    res.json({ authenticated: false });
  }
});

app.listen(port, () => {
  console.log(`Admin server running on http://localhost:${port}`);
  console.log('Admin credentials: harshini / dabbu');
});

