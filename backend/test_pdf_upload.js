const main = async () => {
  console.log('1. Logging in...');
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alex@eduvision.org', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;
  console.log('Logged in successfully.');

  console.log('\n2. Building FormData containing mock PDF file...');
  const form = new FormData();
  form.append('title', 'Direct API PDF Scan Test');
  form.append('subject', 'Science PDF');
  form.append('category', 'physics');
  
  // Create mock PDF blob
  const blob = new Blob(['%PDF-1.4 mock pdf data'], { type: 'application/pdf' });
  form.append('file', blob, 'test_syllabus.pdf');

  console.log('\n3. Posting upload request to backend server...');
  const res = await fetch('http://localhost:5000/api/notes', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: form
  });

  const responseData = await res.json();
  console.log('Response Status:', res.status);
  console.log('Response Data:', responseData);
};

main().catch(err => {
  console.error('Test Failed:', err.message);
});
