const main = async () => {
  const email = 'alex@eduvision.org';
  const password = 'password123';
  
  console.log('1. Logging in to get token...');
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;
  console.log('Login successful. Token:', token.substring(0, 15) + '...');

  console.log('\n2. Testing POST /api/diagrams (Uploading simulated biology plant cell)...');
  const form = new FormData();
  form.append('title', 'Plant Cell Diagram analysis');
  form.append('category', 'biology');
  
  const blob = new Blob(['%PNG dummy image data'], { type: 'image/png' });
  form.append('file', blob, 'plant_cell.png');

  const postRes = await fetch('http://localhost:5000/api/diagrams', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: form
  });
  const postData = await postRes.json();
  console.log('POST Result status:', postRes.status, postData.message || 'Stored');
  console.log('Generated Hotspots Metadata:');
  postData.data.hotspots.forEach(spot => {
    console.log(`  - Spot [${spot.indicator}] at top:${spot.coords.top}/left:${spot.coords.left}: "${spot.title}" - ${spot.description.substring(0, 50)}...`);
  });
  const diagramId = postData.data._id;

  console.log('\n3. Testing GET /api/diagrams (Listing all diagrams)...');
  const listRes = await fetch('http://localhost:5000/api/diagrams', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const listData = await listRes.json();
  console.log('GET List Result status:', listRes.status, `Count: ${listData.count}`);

  console.log(`\n4. Testing GET /api/diagrams/${diagramId} (Fetching diagram details)...`);
  const getRes = await fetch(`http://localhost:5000/api/diagrams/${diagramId}`, {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const getData = await getRes.json();
  console.log('GET Detail Result status:', getRes.status, `Title: "${getData.data.title}"`);
  if (getData.data.hotspots.length > 0) {
    console.log('\n🎉 SUCCESS: Diagram analysis API completed successfully and stored in MongoDB!');
  } else {
    throw new Error('Data validation check failed! Hotspots are empty.');
  }
};

main().catch(err => {
  console.error('\n💥 Diagram Test Failed:', err.message);
});
