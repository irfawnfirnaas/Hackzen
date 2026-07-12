const main = async () => {
  const email = 'alex@eduvision.org';
  const password = 'password123';
  
  console.log('1. Attempting Register fallback...');
  try {
    const regRes = await fetch('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alex Johnson', email, password })
    });
    const regData = await regRes.json();
    console.log('Registration Response status:', regRes.status, regData.message || 'User registered');
  } catch (e) {
    console.log('Registration skipped or failed:', e.message);
  }

  console.log('\n2. Attempting Login...');
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginData.message}`);
  }
  const token = loginData.token;
  console.log('Login successful. JWT token retrieved: Bearer ' + token.substring(0, 20) + '...');

  console.log('\n3. Creating Note via POST /api/notes...');
  const createRes = await fetch('http://localhost:5000/api/notes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      title: 'Scanned Verification Study Note',
      subject: 'Science Check',
      category: 'science',
      content: 'Verification content confirming the full-stack endpoints are running.'
    })
  });
  const createData = await createRes.json();
  console.log('Create Note Response status:', createRes.status, createData.message || 'Saved note');

  console.log('\n4. Fetching Notes list via GET /api/notes...');
  const listRes = await fetch('http://localhost:5000/api/notes', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const listData = await listRes.json();
  console.log('Retrieve Notes Response status:', listRes.status, `Count: ${listData.count}`);
  console.log('Notes items stored in MongoDB:');
  listData.data.forEach((note, i) => {
    console.log(`  [${i + 1}] Title: "${note.title}" | Subject: "${note.subject}"`);
  });
};

main().catch(err => {
  console.error('\n💥 Connection Failed: Make sure your backend server is actively running! Error details:', err.message);
});
