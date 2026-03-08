const { connectDB } = require('./mongodb_config');
const { Admin, User } = require('./models');

async function testMongoDBConnection() {
  console.log('Testing MongoDB Atlas connection...');
  
  try {
    // Test connection
    await connectDB();
    console.log('✅ MongoDB connection successful');
    
    // Test admin user creation
    console.log('\nTesting admin user creation...');
    const existingAdmin = await Admin.findOne({ username: 'harshini' });
    
    if (!existingAdmin) {
      console.log('Creating test admin user...');
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash('dabbu', 10);
      
      const newAdmin = new Admin({
        username: 'harshini',
        password: hashedPassword,
        email: 'admin@elevatepath.com'
      });
      
      await newAdmin.save();
      console.log('✅ Admin user created successfully');
    } else {
      console.log('✅ Admin user already exists');
    }
    
    // Test user creation
    console.log('\nTesting user creation...');
    const testUser = await User.findOne({ username: 'testuser' });
    
    if (!testUser) {
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash('testpass', 10);
      
      const newUser = new User({
        username: 'testuser',
        email: 'test@example.com',
        password: hashedPassword,
        role: 'user'
      });
      
      await newUser.save();
      console.log('✅ Test user created successfully');
    } else {
      console.log('✅ Test user already exists');
    }
    
    // Test data retrieval
    console.log('\nTesting data retrieval...');
    const adminCount = await Admin.countDocuments();
    const userCount = await User.countDocuments();
    
    console.log(`✅ Found ${adminCount} admin(s) and ${userCount} user(s)`);
    
    console.log('\n🎉 All MongoDB tests passed!');
    console.log('\nNext steps:');
    console.log('1. Update your MongoDB Atlas connection string in mongodb_config.js');
    console.log('2. Update your MongoDB Atlas connection string in mongodb_connect.php');
    console.log('3. Start your server with: node admin_server.js');
    console.log('4. Test admin login with: harshini / dabbu');
    
  } catch (error) {
    console.error('❌ MongoDB test failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Check your MongoDB Atlas connection string');
    console.log('2. Verify your IP is whitelisted in MongoDB Atlas');
    console.log('3. Ensure your database user has proper permissions');
    console.log('4. Check your internet connection');
  }
  
  process.exit(0);
}

// Run the test
testMongoDBConnection();
