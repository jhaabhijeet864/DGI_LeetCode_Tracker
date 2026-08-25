
fetch('https://leetcode.com/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: 'query recentAcSubmissions($username: String!, $limit: Int!) { recentAcSubmissionList(username: $username, limit: $limit) { titleSlug } }',
    variables: { username: 'aaryand102', limit: 200 }
  })
})
.then(r => r.json())
.then(d => {
  console.log(d.data.recentAcSubmissionList.length);
  console.log(d.data.recentAcSubmissionList.slice(0, 5));
})
.catch(console.error);
