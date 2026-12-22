/**
 * End-to-end API test suite for Global Connect.
 *
 * Usage:
 *   1. Start MongoDB and the server with a known JWT_SECRET:
 *        JWT_SECRET=test-secret MONGO_URI=... npm start
 *   2. Run:
 *        BASE_URL=http://localhost:5000 JWT_SECRET=test-secret npm test
 *
 * Uses only Node's built-in fetch (Node 18+). Creates uniquely-named test
 * users on each run so it never deletes or resets existing data.
 */
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const MONGO_URI = process.env.MONGO_URI || '';

let passed = 0;
let failed = 0;
const failures = [];

const check = (name, condition, details = '') => {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${details ? ` -- ${details}` : ''}`);
    console.log(`  FAIL  ${name}${details ? ` -- ${details}` : ''}`);
  }
};

const request = async (method, path, { token, body, headers = {}, raw = false } = {}) => {
  const opts = { method, headers: { ...headers } };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) {
    if (raw) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${BASE_URL}${path}`, opts);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, body: json, text };
};

const section = (title) => console.log(`\n== ${title} ==`);

const run = async () => {
  const stamp = Date.now();
  const userA = { name: 'Alice Tester', email: `alice.${stamp}@example.com`, password: 'Password123!' };
  const userB = { name: 'Bob Tester', email: `bob.${stamp}@example.com`, password: 'Password456!' };
  let tokenA = '';
  let tokenB = '';
  let idA = '';
  let idB = '';

  // -------------------------------------------------------------------------
  section('Health & deployment basics');
  {
    const res = await request('GET', '/api/health');
    check('GET /api/health returns 200', res.status === 200, `status=${res.status}`);
    check('Health reports database connected', res.body?.db === 'connected', `db=${res.body?.db}`);
    const missing = await request('GET', '/api/does-not-exist');
    check('Unknown API route returns JSON 404', missing.status === 404 && typeof missing.body?.message === 'string', `status=${missing.status}`);
  }

  // -------------------------------------------------------------------------
  section('Registration');
  {
    const res = await request('POST', '/api/auth/register', { body: userA });
    check('Register valid user returns 201', res.status === 201, `status=${res.status} body=${res.text.slice(0, 120)}`);
    check('Register returns JWT token', typeof res.body?.token === 'string' && res.body.token.split('.').length === 3);
    check('Register response never exposes password hash', res.body?.user && !('password' in res.body.user));
    tokenA = res.body?.token || '';
    idA = res.body?.user?._id || '';

    const dup = await request('POST', '/api/auth/register', { body: { ...userA, email: userA.email.toUpperCase() } });
    check('Duplicate email (different case) returns 409', dup.status === 409, `status=${dup.status}`);

    const badEmail = await request('POST', '/api/auth/register', { body: { name: 'X', email: 'not-an-email', password: 'Password1' } });
    check('Invalid email returns 400', badEmail.status === 400, `status=${badEmail.status}`);

    const shortPw = await request('POST', '/api/auth/register', { body: { name: 'Shorty', email: `short.${stamp}@example.com`, password: '123' } });
    check('Short password returns 400', shortPw.status === 400, `status=${shortPw.status}`);

    const missing = await request('POST', '/api/auth/register', { body: { email: `missing.${stamp}@example.com` } });
    check('Missing fields returns 400', missing.status === 400, `status=${missing.status}`);

    const resB = await request('POST', '/api/auth/register', { body: userB });
    check('Register second user returns 201', resB.status === 201, `status=${resB.status}`);
    tokenB = resB.body?.token || '';
    idB = resB.body?.user?._id || '';
  }

  // -------------------------------------------------------------------------
  section('Login');
  {
    const ok = await request('POST', '/api/auth/login', { body: { email: userA.email, password: userA.password } });
    check('Login with valid credentials returns 200 + token', ok.status === 200 && typeof ok.body?.token === 'string', `status=${ok.status}`);
    check('Login response excludes password', ok.body?.user && !('password' in ok.body.user));

    const upper = await request('POST', '/api/auth/login', { body: { email: userA.email.toUpperCase(), password: userA.password } });
    check('Login is case-insensitive on email', upper.status === 200, `status=${upper.status}`);

    const wrong = await request('POST', '/api/auth/login', { body: { email: userA.email, password: 'WrongPassword!' } });
    check('Wrong password returns 401 with clear message', wrong.status === 401 && /invalid email or password/i.test(wrong.body?.message || ''), `status=${wrong.status} msg=${wrong.body?.message}`);

    const unknown = await request('POST', '/api/auth/login', { body: { email: `nobody.${stamp}@example.com`, password: 'whatever' } });
    check('Unknown email returns 401 with same generic message', unknown.status === 401 && unknown.body?.message === wrong.body?.message, `status=${unknown.status}`);

    const missing = await request('POST', '/api/auth/login', { body: { email: userA.email } });
    check('Missing password returns 400', missing.status === 400, `status=${missing.status}`);
  }

  // -------------------------------------------------------------------------
  section('Existing / legacy account compatibility');
  if (MONGO_URI) {
    const mongoose = require('mongoose');
    const conn = await mongoose.createConnection(MONGO_URI).asPromise();
    const legacyEmail = `Legacy.User.${stamp}@Example.com`;
    const legacyPassword = 'LegacyPass123!';
    const hash = await bcrypt.hash(legacyPassword, 10);
    await conn.collection('users').insertOne({
      name: 'Legacy User',
      email: legacyEmail, // mixed-case, stored before normalization existed
      password: hash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const res = await request('POST', '/api/auth/login', { body: { email: legacyEmail.toLowerCase(), password: legacyPassword } });
    check('Pre-existing mixed-case account can still log in', res.status === 200 && Boolean(res.body?.token), `status=${res.status}`);
    await conn.collection('users').deleteOne({ email: legacyEmail });
    await conn.close();
  } else {
    console.log('  SKIP  legacy account test (MONGO_URI not provided)');
  }

  // -------------------------------------------------------------------------
  section('JWT / protected routes / session persistence');
  {
    const me = await request('GET', '/api/auth/me', { token: tokenA });
    check('GET /api/auth/me with token returns the user', me.status === 200 && me.body?.user?.email === userA.email, `status=${me.status}`);
    check('/me does not leak password', me.body?.user && !('password' in me.body.user));

    const noToken = await request('GET', '/api/auth/me');
    check('Protected route without token returns 401 NO_TOKEN', noToken.status === 401 && noToken.body?.code === 'NO_TOKEN', `status=${noToken.status} code=${noToken.body?.code}`);

    const badToken = await request('GET', '/api/auth/me', { token: 'abc.def.ghi' });
    check('Protected route with invalid token returns 401 TOKEN_INVALID', badToken.status === 401 && badToken.body?.code === 'TOKEN_INVALID', `status=${badToken.status} code=${badToken.body?.code}`);

    const expired = jwt.sign({ id: idA }, JWT_SECRET, { expiresIn: -10 });
    const expiredRes = await request('GET', '/api/auth/me', { token: expired });
    check('Expired token returns 401 TOKEN_EXPIRED', expiredRes.status === 401 && expiredRes.body?.code === 'TOKEN_EXPIRED', `status=${expiredRes.status} code=${expiredRes.body?.code}`);

    const wrongSecret = jwt.sign({ id: idA }, 'some-other-secret', { expiresIn: '1h' });
    const forged = await request('GET', '/api/auth/me', { token: wrongSecret });
    check('Token signed with wrong secret is rejected', forged.status === 401, `status=${forged.status}`);

    const ghost = jwt.sign({ id: '0123456789abcdef01234567' }, JWT_SECRET, { expiresIn: '1h' });
    const ghostRes = await request('GET', '/api/auth/me', { token: ghost });
    check('Token for deleted/nonexistent user returns 401 USER_NOT_FOUND', ghostRes.status === 401 && ghostRes.body?.code === 'USER_NOT_FOUND', `status=${ghostRes.status} code=${ghostRes.body?.code}`);

    const logout = await request('POST', '/api/auth/logout', { token: tokenA });
    check('POST /api/auth/logout returns 200', logout.status === 200, `status=${logout.status}`);

    const protectedNoAuth = await request('GET', '/api/users/me');
    check('GET /api/users/me without token returns 401', protectedNoAuth.status === 401, `status=${protectedNoAuth.status}`);
  }

  // -------------------------------------------------------------------------
  section('Profile management');
  {
    const upd = await request('PUT', '/api/users/update', {
      token: tokenA,
      body: { name: 'Alice Updated', bio: 'Full stack developer', location: 'Bengaluru', company: 'Acme', skills: 'React, Node.js, react , MongoDB', password: 'hacked', connections: [idB] },
    });
    check('Profile update succeeds', upd.status === 200 && upd.body?.name === 'Alice Updated', `status=${upd.status}`);
    check('Skills are trimmed/deduplicated', Array.isArray(upd.body?.skills) && upd.body.skills.length === 3, JSON.stringify(upd.body?.skills));
    check('Update ignores password and connections fields', !('password' in upd.body) && (upd.body.connections || []).length === 0, JSON.stringify(upd.body?.connections));

    const loginAgain = await request('POST', '/api/auth/login', { body: { email: userA.email, password: userA.password } });
    check('Password unchanged after profile update', loginAgain.status === 200, `status=${loginAgain.status}`);

    const edu = await request('POST', '/api/users/education', { token: tokenA, body: { school: 'Test University', degree: 'B.Tech', fieldOfStudy: 'CS' } });
    check('Add education works', edu.status === 201 && edu.body?.education?.length === 1, `status=${edu.status}`);

    const exp = await request('POST', '/api/users/experience', { token: tokenA, body: { company: 'Acme', position: 'Engineer' } });
    check('Add experience works', exp.status === 201 && exp.body?.experience?.length === 1, `status=${exp.status}`);

    const delEdu = await request('DELETE', `/api/users/education/${edu.body.education[0]._id}`, { token: tokenA });
    check('Delete education works', delEdu.status === 200 && delEdu.body?.education?.length === 0, `status=${delEdu.status}`);
  }

  // -------------------------------------------------------------------------
  section('User listing, search & skills filter');
  {
    const list = await request('GET', '/api/users', { token: tokenA });
    check('List users returns 200', list.status === 200 && Array.isArray(list.body?.users), `status=${list.status}`);
    check('List excludes current user', (list.body?.users || []).every((u) => u._id !== idA));
    check('List never includes password hashes', (list.body?.users || []).every((u) => !('password' in u)));

    const bySearch = await request('GET', `/api/users?search=${encodeURIComponent('Bob Tester')}`, { token: tokenA });
    check('Search by name finds user B', bySearch.body?.users?.some((u) => u._id === idB), JSON.stringify(bySearch.body?.users?.map((u) => u.name)));

    const bySkill = await request('GET', '/api/users?skill=React', { token: tokenB });
    check('Skills filter (case-insensitive) finds Alice', bySkill.body?.users?.some((u) => u._id === idA), JSON.stringify(bySkill.body?.users?.map((u) => u.name)));

    const byLocation = await request('GET', '/api/users?location=Bengaluru', { token: tokenB });
    check('Location filter finds Alice', byLocation.body?.users?.some((u) => u._id === idA));

    const globalSearch = await request('GET', '/api/search?query=Alice', { token: tokenA });
    check('Global search returns results without passwords', globalSearch.status === 200 && Array.isArray(globalSearch.body?.users) && globalSearch.body.users.every((u) => !('password' in u)), `status=${globalSearch.status}`);

    const globalNoAuth = await request('GET', '/api/search?query=Alice');
    check('Global search requires authentication', globalNoAuth.status === 401, `status=${globalNoAuth.status}`);
  }

  // -------------------------------------------------------------------------
  section('Connections');
  {
    const self = await request('POST', `/api/users/connect/${idA}`, { token: tokenA });
    check('Cannot connect to yourself', self.status === 400, `status=${self.status}`);

    const sent = await request('POST', `/api/users/connect/${idB}`, { token: tokenA });
    check('Send connection request', sent.status === 200 && sent.body?.status === 'requested', `status=${sent.status}`);

    const dup = await request('POST', `/api/users/connect/${idB}`, { token: tokenA });
    check('Duplicate connection request rejected', dup.status === 400, `status=${dup.status}`);

    const requests = await request('GET', '/api/users/requests', { token: tokenB });
    check('Recipient sees pending request', requests.body?.requests?.some((r) => r._id === idA));

    const accept = await request('POST', `/api/users/accept/${idA}`, { token: tokenB });
    check('Accept connection request', accept.status === 200, `status=${accept.status}`);

    const connA = await request('GET', '/api/users/connections', { token: tokenA });
    const connB = await request('GET', '/api/users/connections', { token: tokenB });
    check('Connection appears for both users', connA.body?.connections?.some((u) => u._id === idB) && connB.body?.connections?.some((u) => u._id === idA));
  }

  // -------------------------------------------------------------------------
  section('Bookmarks');
  {
    const add = await request('POST', `/api/users/bookmarks/${idB}`, { token: tokenA });
    check('Bookmark a profile', add.status === 200 && add.body?.bookmarked === true, `status=${add.status}`);

    const list = await request('GET', '/api/users/bookmarks', { token: tokenA });
    check('Bookmarked profile appears in saved list', list.body?.bookmarks?.some((u) => u._id === idB));

    const remove = await request('POST', `/api/users/bookmarks/${idB}`, { token: tokenA });
    check('Bookmark toggles off', remove.body?.bookmarked === false, JSON.stringify(remove.body));

    const self = await request('POST', `/api/users/bookmarks/${idA}`, { token: tokenA });
    check('Cannot bookmark yourself', self.status === 400, `status=${self.status}`);
  }

  // -------------------------------------------------------------------------
  section('Posts / feed');
  {
    const created = await request('POST', '/api/posts', { token: tokenA, body: { content: `Hello from Alice ${stamp}` } });
    check('Create text post', created.status === 201 && created.body?.content === `Hello from Alice ${stamp}`, `status=${created.status}`);
    const postId = created.body?._id;

    const empty = await request('POST', '/api/posts', { token: tokenA, body: { content: '   ' } });
    check('Empty post rejected with 400', empty.status === 400, `status=${empty.status}`);

    const feedA = await request('GET', '/api/posts/feed', { token: tokenA });
    check('Own post appears in feed', feedA.status === 200 && feedA.body?.some((p) => p._id === postId), `status=${feedA.status}`);

    const feedB = await request('GET', '/api/posts/feed', { token: tokenB });
    check("Connection's post appears in Bob's feed", feedB.body?.some((p) => p._id === postId));

    const like1 = await request('PUT', `/api/posts/${postId}/like`, { token: tokenB });
    check('Like adds one like', like1.status === 200 && like1.body?.likes?.length === 1, `likes=${like1.body?.likes?.length}`);
    const like2 = await request('PUT', `/api/posts/${postId}/like`, { token: tokenB });
    check('Second like toggles it off', like2.body?.likes?.length === 0, `likes=${like2.body?.likes?.length}`);
    const like3 = await request('PUT', `/api/posts/${postId}/like`, { token: tokenA });
    check('Owner can like the post', like3.body?.likes?.length === 1, `likes=${like3.body?.likes?.length}`);

    const comment = await request('POST', `/api/posts/${postId}/comment`, { token: tokenB, body: { text: 'Nice post!' } });
    check('Comment is added', comment.status === 201 && comment.body?.comments?.length === 1, `status=${comment.status}`);

    const emptyComment = await request('POST', `/api/posts/${postId}/comment`, { token: tokenB, body: { text: '' } });
    check('Empty comment rejected', emptyComment.status === 400, `status=${emptyComment.status}`);

    const delForbidden = await request('DELETE', `/api/posts/${postId}`, { token: tokenB });
    check("Cannot delete another user's post", delForbidden.status === 403, `status=${delForbidden.status}`);

    const del = await request('DELETE', `/api/posts/${postId}`, { token: tokenA });
    check('Owner can delete post', del.status === 200, `status=${del.status}`);
  }

  // -------------------------------------------------------------------------
  section('Jobs');
  {
    const job = await request('POST', '/api/jobs', { token: tokenA, body: { title: 'Backend Engineer', description: 'Build APIs', skills: 'Node.js, MongoDB', location: 'Remote' } });
    check('Create job returns 201', job.status === 201 && job.body?._id, `status=${job.status}`);
    const jobId = job.body?._id;

    const missing = await request('POST', '/api/jobs', { token: tokenA, body: { title: '' } });
    check('Job without title/description rejected', missing.status === 400, `status=${missing.status}`);

    const list = await request('GET', '/api/jobs?search=Backend&location=Remote', { token: tokenB });
    check('Filtered job list finds the job', list.status === 200 && list.body?.some((j) => j._id === jobId));

    const own = await request('POST', `/api/jobs/${jobId}/apply`, { token: tokenA });
    check('Cannot apply to own job', own.status === 400, `status=${own.status}`);

    const apply = await request('POST', `/api/jobs/${jobId}/apply`, { token: tokenB });
    check('Apply to job succeeds', apply.status === 200, `status=${apply.status}`);

    const applyDup = await request('POST', `/api/jobs/${jobId}/apply`, { token: tokenB });
    check('Duplicate application rejected', applyDup.status === 400, `status=${applyDup.status}`);

    const save = await request('POST', `/api/jobs/${jobId}/save`, { token: tokenB });
    check('Save job succeeds', save.status === 200, `status=${save.status}`);

    const unsave = await request('DELETE', `/api/jobs/${jobId}/save`, { token: tokenB });
    check('Unsave job succeeds', unsave.status === 200, `status=${unsave.status}`);

    const closeForbidden = await request('PUT', `/api/jobs/${jobId}/close`, { token: tokenB });
    check('Non-owner cannot close job', closeForbidden.status === 403, `status=${closeForbidden.status}`);

    const close = await request('PUT', `/api/jobs/${jobId}/close`, { token: tokenA });
    check('Owner can close job', close.status === 200, `status=${close.status}`);
  }

  // -------------------------------------------------------------------------
  section('Messages');
  {
    const send = await request('POST', '/api/messages', { token: tokenA, body: { receiver: idB, message: 'Hi Bob!' } });
    check('Send message returns 201', send.status === 201 && send.body?.message === 'Hi Bob!', `status=${send.status}`);

    const get = await request('GET', `/api/messages/${idA}`, { token: tokenB });
    check('Recipient can read conversation', get.status === 200 && get.body?.some((m) => m.message === 'Hi Bob!'), `status=${get.status}`);

    const self = await request('POST', '/api/messages', { token: tokenA, body: { receiver: idA, message: 'self' } });
    check('Cannot message yourself', self.status === 400, `status=${self.status}`);

    const contacts = await request('GET', '/api/messages/user-profile', { token: tokenA });
    check('Messaging contacts exclude current user', contacts.status === 200 && contacts.body?.every((u) => u._id !== idA));

    const convs = await request('GET', '/api/messages/conversations', { token: tokenB });
    check('Conversations list includes partner', convs.status === 200 && convs.body?.some((c) => c.user?._id === idA));
  }

  // -------------------------------------------------------------------------
  section('Admin & security');
  {
    const badLogin = await request('POST', '/api/admin/login', { body: { email: 'x@y.z', password: 'nope' } });
    check('Admin login with wrong credentials is rejected', [401, 503].includes(badLogin.status), `status=${badLogin.status}`);

    const users = await request('GET', '/api/admin/all-users');
    check('Admin users endpoint requires admin token', users.status === 401, `status=${users.status}`);

    const userTokenAsAdmin = await request('GET', '/api/admin/all-users', { headers: { atoken: tokenA } });
    check('Regular user JWT cannot access admin endpoints', userTokenAsAdmin.status === 403, `status=${userTokenAsAdmin.status}`);
  }

  // -------------------------------------------------------------------------
  section('CORS');
  {
    const preflight = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,authorization' },
    });
    check('Preflight from allowed origin returns ACAO header', preflight.headers.get('access-control-allow-origin') === 'http://localhost:5173', `acao=${preflight.headers.get('access-control-allow-origin')}`);

    const evil = await fetch(`${BASE_URL}/api/auth/login`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example.com', 'Access-Control-Request-Method': 'POST' } });
    check('Preflight from disallowed origin gets no ACAO header', !evil.headers.get('access-control-allow-origin'), `acao=${evil.headers.get('access-control-allow-origin')}`);
  }

  // -------------------------------------------------------------------------
  section('SPA serving (only when frontend/dist is built)');
  {
    const root = await fetch(`${BASE_URL}/`);
    const ct = root.headers.get('content-type') || '';
    if (ct.includes('text/html')) {
      const html = await root.text();
      check('Root serves built React app', root.status === 200 && html.includes('<div id="root">'));
      const spa = await fetch(`${BASE_URL}/profile/some-client-route`);
      const spaHtml = await spa.text();
      check('Client-side route falls back to index.html', spa.status === 200 && spaHtml.includes('<div id="root">'), `status=${spa.status}`);
    } else {
      console.log('  SKIP  SPA not built (run `npm run build` to enable these checks)');
    }
  }

  // -------------------------------------------------------------------------
  console.log(`\n========================================`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('Failures:');
    failures.forEach((f) => console.log(` - ${f}`));
  }
  console.log(`========================================`);
  process.exit(failed > 0 ? 1 : 0);
};

run().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
