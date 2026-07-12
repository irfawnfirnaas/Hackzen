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

  console.log('\n2. Fetching notes to get an active note ID...');
  const listRes = await fetch('http://localhost:5000/api/notes', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const listData = await listRes.json();
  const note = listData.data[0];
  if (!note) {
    throw new Error('No notes found in library to test progress sync on.');
  }
  const noteId = note._id;
  console.log(`Active Note selected: "${note.title}" with ID ${noteId}`);

  console.log('\n3. Testing GET /api/notes/:id/progress (initial progress)...');
  const getRes = await fetch(`http://localhost:5000/api/notes/${noteId}/progress`, {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const getData = await getRes.json();
  console.log('GET Progress Response status:', getRes.status, getData.data);

  console.log('\n4. Testing PATCH /api/notes/:id/progress (updating word index to 42)...');
  const patchRes = await fetch(`http://localhost:5000/api/notes/${noteId}/progress`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ currentWordIndex: 42 })
  });
  const patchData = await patchRes.json();
  console.log('PATCH Progress Response status:', patchRes.status, patchData.message || 'Saved', patchData.data);

  console.log('\n5. Re-fetching GET /api/notes/:id/progress to verify resumption index matches...');
  const getRes2 = await fetch(`http://localhost:5000/api/notes/${noteId}/progress`, {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const getData2 = await getRes2.json();
  console.log('GET Progress Re-fetch Response status:', getRes2.status, getData2.data);
  if (getData2.data.currentWordIndex === 42) {
    console.log('\n🎉 SUCCESS: Reading progress successfully synced and verified on MongoDB!');
  } else {
    throw new Error(`Data mismatch! Expected 42, got ${getData2.data.currentWordIndex}`);
  }
};

main().catch(err => {
  console.error('\n💥 Progress Test Failed:', err.message);
});
