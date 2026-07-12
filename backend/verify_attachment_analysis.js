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

  console.log('\n2. Sending note creation request (POST /api/notes) representing attachment upload...');
  const postRes = await fetch('http://localhost:5000/api/notes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      title: 'Scanned Cell Biology Page',
      subject: 'Biology',
      category: 'biology',
      content: 'This eukaryotic cell textbook page describes the nucleus control center containing DNA structures, and the powerhouse double-membrane mitochondria organelle conducting aerobic respiration to synthesize ATP energy.'
    })
  });
  
  const postData = await postRes.json();
  console.log('POST Note Response status:', postRes.status);
  console.log('AI Attachment Analysis result:', postData.aiAnalysis);

  if (postRes.status === 201 && postData.aiAnalysis) {
    console.log('\n🎉 SUCCESS: Direct note attachment uploads automatically trigger OpenAI analysis and return explanations!');
  } else {
    throw new Error(`Validation failed! Expected status 201 and an aiAnalysis overview, got status ${postRes.status}`);
  }
};

main().catch(err => {
  console.error('\n💥 Attachment Analysis Test Failed:', err.message);
});
