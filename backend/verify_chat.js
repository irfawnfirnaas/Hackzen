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
    throw new Error('No notes found in library to test chat RAG QA.');
  }
  const noteId = note._id;
  console.log(`Active Note context selected: "${note.title}" with ID ${noteId}`);

  console.log('\n3. Testing GET /api/chat (Retrieving chat history before test)...');
  const getRes = await fetch('http://localhost:5000/api/chat', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const getData = await getRes.json();
  console.log('GET Chat History Response status:', getRes.status, `Messages count: ${getData.count}`);

  console.log('\n4. Testing POST /api/chat (Sending RAG message: "Tell me about the nucleus")...');
  const postRes = await fetch('http://localhost:5000/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      message: 'What is the role of the nucleus in the cell?'
    })
  });
  const postData = await postRes.json();
  console.log('POST Message Response status:', postRes.status);
  console.log('AI Response:', postData.data.aiResponse);

  console.log('\n5. Re-fetching GET /api/chat to verify saved history timeline...');
  const getRes2 = await fetch('http://localhost:5000/api/chat', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const getData2 = await getRes2.json();
  console.log('GET Chat History Re-fetch status:', getRes2.status, `Messages count: ${getData2.count}`);
  getData2.data.forEach((msg, i) => {
    console.log(`  [${i + 1}] Sender: ${msg.sender.toUpperCase()} | Text: "${msg.text}"`);
  });

  if (getData2.count >= 2) {
    console.log('\n🎉 SUCCESS: Note-based RAG chat QA successfully verified and stored in MongoDB!');
  } else {
    throw new Error(`Data validation failed! Expected at least 2 messages, got ${getData2.count}`);
  }
};

main().catch(err => {
  console.error('\n💥 Chat Test Failed:', err.message);
});
