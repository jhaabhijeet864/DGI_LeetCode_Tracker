// Test script using native fetch
async function testAPIs(username) {
  console.log(`Testing LeetCode fetch for user: ${username}`);
  
  const endpoints = [
    `https://leetcode-stats-api.herokuapp.com/${username}`,
    `https://alfa-leetcode-api.onrender.com/userProfile/${username}`,
    `https://alfa-leetcode-api.onrender.com/${username}/submission`,
    `https://leetcode-api-faisalshohag.vercel.app/${username}`
  ];

  for (const url of endpoints) {
    try {
      console.log(`\nFetching ${url}...`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        console.log(`SUCCESS from ${url}:`, Object.keys(data));
        const cal = data.submissionCalendar || data.submission_calendar;
        if (cal) {
          console.log('Submission Calendar sample:', typeof cal, Object.entries(typeof cal === 'string' ? JSON.parse(cal) : cal).slice(0, 3));
        }
      } else {
        console.log(`FAILED ${url}: HTTP ${res.status}`);
      }
    } catch (e) {
      console.log(`ERROR ${url}:`, e.message);
    }
  }
}

testAPIs('jhaabhijeet864');
