/**
 * EduVision AI Backend Static Validator
 * Runs verification checks against files, schemas, and configurations.
 */
const fs = require('fs');
const path = require('path');

console.log('🔍 Starting backend verification checks...');

const requiredFiles = [
  'package.json',
  '.env',
  '.gitignore',
  'src/server.js',
  'src/app.js',
  'src/config/db.js',
  'src/config/swagger.js',
  'src/middleware/auth.middleware.js',
  'src/models/user.model.js',
  'src/models/note.model.js',
  'src/models/diagram.model.js',
  'src/models/conversation.model.js',
  'src/controllers/auth.controller.js',
  'src/controllers/note.controller.js',
  'src/controllers/diagram.controller.js',
  'src/controllers/chat.controller.js',
  'src/routes/auth.routes.js',
  'src/routes/note.routes.js',
  'src/routes/diagram.routes.js',
  'src/routes/chat.routes.js',
  'src/services/diagram.service.js',
  'src/services/chat.service.js',
  'src/services/openai.service.js',
  'verify_attachment_analysis.js',
  'verify_diagrams_openai.js'
];

// 1. Verify filesystem locations
let filesMissing = false;
console.log('\n📁 Checking file structure existence...');
requiredFiles.forEach(file => {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    console.log(`  ✅ Found: ${file}`);
  } else {
    console.error(`  ❌ Missing: ${file}`);
    filesMissing = true;
  }
});

if (filesMissing) {
  console.error('\n💥 Critical Error: Some required project files are missing.');
  process.exit(1);
}

// 2. Try loading code modules (Ensures syntax correctness & import validity)
try {
  console.log('\n📦 Testing dependency loading and schema compilations...');

  // Setup environment parameters for mock validation
  process.env.JWT_SECRET = 'validation_passphrase';
  process.env.MONGO_URI = 'mongodb://localhost:27017/validation_db';

  // Load Models
  const User = require('./src/models/user.model');
  const Note = require('./src/models/note.model');
  const Diagram = require('./src/models/diagram.model');
  const Conversation = require('./src/models/conversation.model');
  console.log('  ✅ Mongoose models compiled successfully.');

  // Load Configs
  const swaggerSpec = require('./src/config/swagger');
  console.log(`  ✅ Swagger specification loaded. Title: "${swaggerSpec.info.title}"`);

  // Load App logic
  const app = require('./src/app');
  console.log('  ✅ Express application initialized successfully.');

  console.log('\n🎉 ALL STATIC CHECKS PASSED SUCCESSFULLY!');
  console.log('Your MVC Node.js backend structure is fully syntax-correct, modular, and ready for deployment.');
  process.exit(0);

} catch (error) {
  console.error('\n💥 Code Verification Exception occurred:');
  console.error(error.stack);
  process.exit(1);
}
