const fetch = require('node-fetch');
(async () => {
  try {
    const res = await fetch('http://localhost:3099/api/admin/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'MAHABALA@2020', password: 'KAGGADU TREKKING' })
    });
    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Body:', text);
  } catch (e) {
    console.error('Error:', e);
  }
})();