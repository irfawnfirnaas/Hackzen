const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/eduvision_db';

const main = async () => {
  console.log(`Connecting to: ${MONGO_URI}...`);
  await mongoose.connect(MONGO_URI);
  
  // Use loose schemas to dump whatever is inside
  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }), 'users');
  const Note = mongoose.model('Note', new mongoose.Schema({}, { strict: false }), 'notes');
  
  const users = await User.find({});
  const notes = await Note.find({});
  
  console.log('\n👥 REGISTERED USERS IN MONGODB:');
  if (users.length === 0) {
    console.log('  (No users found)');
  }
  users.forEach((u, i) => {
    console.log(`  [${i + 1}] ID: ${u._id} | Name: "${u.name}" | Email: "${u.email}"`);
  });
  
  console.log('\n📝 STUDY NOTES IN MONGODB:');
  if (notes.length === 0) {
    console.log('  (No notes found)');
  }
  notes.forEach((n, i) => {
    console.log(`  [${i + 1}] ID: ${n._id} | Title: "${n.title}" | Subject: "${n.subject}" | Progress: Word ${n.currentWordIndex || 0} | Last Read: ${n.lastReadAt || 'Never'}`);
  });
  
  await mongoose.connection.close();
  console.log('\nDisconnected.');
};

main().catch(err => {
  console.error('Connection Error:', err.message);
});
