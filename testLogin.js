const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

(async () => {
  try {
    const res = await fetch(`${baseUrl}/api/admin/local-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.LOCAL_ADMIN_EMAIL || "MAHABALA@2020",
        password: process.env.LOCAL_ADMIN_PASSWORD || "KAGGADU TREKKING",
      }),
    });
    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Body:", text);
  } catch (e) {
    console.error("Error:", e);
    process.exitCode = 1;
  }
})();
