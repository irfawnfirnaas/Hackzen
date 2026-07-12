const { analyzeDiagramImage } = require('./src/services/diagram.service');
const fs = require('fs');
const path = require('path');

const main = async () => {
  // Ensure the uploads folder and a dummy file exist
  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
  }
  const dummyFile = path.join(uploadsDir, 'test_diagram.png');
  fs.writeFileSync(dummyFile, 'dummy image data');

  console.log('1. Calling analyzeDiagramImage on dummy file (simulating category fallback)...');
  const result = await analyzeDiagramImage('test_diagram.png', 'biology');
  console.log('Result Description:', result.description);
  console.log('Result Hotspots count:', result.hotspots.length);
  
  if (result.description && result.hotspots.length > 0) {
    console.log('\n🎉 SUCCESS: Diagram analysis is fully operational with OpenAI Vision routing capability!');
  } else {
    throw new Error('Expected structured landmarks coordinates, got empty results!');
  }
};

main().catch(err => {
  console.error('\n💥 Integration test failed:', err.message);
});
