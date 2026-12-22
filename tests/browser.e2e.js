/**
 * Real-browser end-to-end test for the Global Connect UI.
 *
 * Launches headless Chrome/Edge via the DevTools protocol (no extra npm
 * dependencies; uses Node's built-in WebSocket + fetch) and walks through:
 * signup, refresh persistence, wrong-password error, profile editing, search,
 * connect, bookmark, post/like/comment, messaging, jobs, logout, protected
 * routes, expired-token handling, and a mobile viewport check.
 *
 * Usage:
 *   BASE_URL=http://localhost:5000 JWT_SECRET=local-test-secret-change-me node tests/browser.e2e.js
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const jwt = require('jsonwebtoken');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const DEBUG_PORT = Number(process.env.CDP_PORT || 9333);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const findBrowser = () => {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
};

let passed = 0;
let failed = 0;
const failures = [];
const check = (name, cond, details = '') => {
  if (cond) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${details ? ` -- ${details}` : ''}`);
    console.log(`  FAIL  ${name}${details ? ` -- ${details}` : ''}`);
  }
};

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (e) => reject(new Error(`CDP socket error: ${e.message || 'unknown'}`)));
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error.data || '')})`));
        else resolve(msg.result);
      } else if (msg.method) {
        (this.handlers.get(msg.method) || []).forEach((fn) => fn(msg.params));
      }
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    try {
      this.ws.close();
    } catch {
      /* ignore */
    }
  }
}

const run = async () => {
  const browserPath = findBrowser();
  if (!browserPath) {
    console.error('No Chrome/Edge binary found. Set CHROME_PATH.');
    process.exit(2);
  }

  const stamp = Date.now();
  const userA = { name: 'Browser Alice', email: `browser.alice.${stamp}@example.com`, password: 'Password123!' };
  const userB = { name: `Browser Bob ${stamp}`, email: `browser.bob.${stamp}@example.com`, password: 'Password456!' };

  // Create partner user via API so we can test search/connect/message flows.
  const regB = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userB),
  });
  const regBData = await regB.json();
  if (regB.status !== 201) throw new Error(`Could not create partner user: ${regB.status} ${JSON.stringify(regBData)}`);
  const tokenB = regBData.token;
  const idB = regBData.user._id;
  // Give Bob a distinctive skill so the skill-filter test is unambiguous.
  const setupB = await fetch(`${BASE_URL}/api/users/update`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ skills: 'React, Kubernetes' }),
  });
  if (!setupB.ok) throw new Error(`Could not set up partner skills: ${setupB.status}`);
  // A job posted by Bob so Alice can apply to / save someone else's job.
  const bobJobTitle = `E2E Open Role ${stamp}`;
  const bobJobRes = await fetch(`${BASE_URL}/api/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ title: bobJobTitle, description: 'Work with the QA team on browser automation.', location: 'Remote', skills: 'Testing' }),
  });
  if (bobJobRes.status !== 201) throw new Error(`Could not create partner job: ${bobJobRes.status}`);

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gc-cdp-'));
  const chrome = spawn(
    browserPath,
    [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-extensions',
      '--window-size=1366,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp;
  try {
    let version = null;
    for (let i = 0; i < 60; i += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
        if (res.ok) {
          version = await res.json();
          break;
        }
      } catch {
        /* not ready yet */
      }
      await sleep(250);
    }
    if (!version) throw new Error('Chrome DevTools endpoint did not start');

    const targetRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: 'PUT' });
    const target = await targetRes.json();
    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.ready;

    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];

    cdp.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'unknown exception');
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
      }
    });
    cdp.on('Network.responseReceived', (p) => {
      if (p.response.status >= 400 && !p.response.url.includes('favicon')) {
        failedRequests.push(`${p.response.status} ${p.response.url}`);
      }
    });
    cdp.on('Network.loadingFailed', (p) => {
      if (!p.canceled) failedRequests.push(`FAILED ${p.errorText} ${p.requestId}`);
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Log.enable');

    const evaluate = async (expression) => {
      const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) {
        throw new Error(`Eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
      }
      return res.result?.value;
    };

    const navigate = async (url) => {
      await cdp.send('Page.navigate', { url });
      for (let i = 0; i < 100; i += 1) {
        await sleep(120);
        try {
          const ready = await evaluate('document.readyState');
          if (ready === 'complete') return;
        } catch {
          /* navigation in progress */
        }
      }
      throw new Error(`Navigation timeout: ${url}`);
    };

    const waitFor = async (description, expression, timeout = 20000) => {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        try {
          if (await evaluate(expression)) return true;
        } catch {
          /* page might be navigating */
        }
        await sleep(150);
      }
      return false;
    };

    const pathname = () => evaluate('location.pathname');
    const bodyText = () => evaluate('document.body.innerText');

    const setField = (selector, value) =>
      evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`);

    const clickText = (text, selector = 'button, a') =>
      evaluate(`(() => {
        const wanted = ${JSON.stringify(text.toLowerCase())};
        const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
        const el = els.find((e) => e.textContent.trim().toLowerCase() === wanted && !e.disabled)
          || els.find((e) => e.textContent.trim().toLowerCase().includes(wanted) && !e.disabled && e.offsetParent !== null);
        if (!el) return false;
        el.click();
        return true;
      })()`);

    const clickInCard = (userId, text) =>
      evaluate(`(() => {
        const link = document.querySelector('a[href="/profile/${userId}"]');
        const card = link && link.closest('.rounded-xl');
        if (!card) return false;
        const btn = [...card.querySelectorAll('button')].find((b) => b.textContent.toLowerCase().includes(${JSON.stringify(text.toLowerCase())}) && !b.disabled);
        if (!btn) return false;
        btn.click();
        return true;
      })()`);

    // =====================================================================
    console.log('\n== Warm-up (first Chrome request is slow on cold start) ==');
    await navigate(`${BASE_URL}/login`);
    check('Login page renders in browser', await waitFor('login render', "document.body.innerText.includes('Sign In')", 30000), `text=${(await bodyText()).slice(0, 120)}`);

    // =====================================================================
    console.log('\n== Landing & auth redirects ==');
    await navigate(`${BASE_URL}/`);
    check('Landing page shows sign-in CTA', await waitFor('landing', "document.body.innerText.includes('Sign in with Email')"), `text=${(await bodyText()).slice(0, 200)}`);
    await navigate(`${BASE_URL}/profile`);
    check('Protected route redirects unauthenticated user to /login', await waitFor('redirect to login', "location.pathname === '/login' && document.body.innerText.includes('Sign In')"), `path=${await pathname()}`);

    // =====================================================================
    console.log('\n== Signup via UI ==');
    await navigate(`${BASE_URL}/signup`);
    await setField('input[placeholder="Full Name"]', userA.name);
    await setField('input[placeholder="Email"]', userA.email);
    await setField('input[placeholder^="Password"]', userA.password);
    await setField('input[placeholder="Confirm Password"]', userA.password);
    await clickText('Register');
    const signedUp = await waitFor('signup redirect', "location.pathname === '/home'");
    check('Signup redirects to /home (logged in)', signedUp, `path=${await pathname()}`);
    check('Feed greets with empty state for new user', await waitFor('empty feed', "document.body.innerText.includes('Your feed is empty')"));

    // =====================================================================
    console.log('\n== Session persistence after refresh ==');
    await cdp.send('Page.reload');
    await waitFor('reload', "document.readyState === 'complete'");
    check('Still authenticated on /home after page refresh', await waitFor('still authed', "location.pathname === '/home' && document.body.innerText.includes('Start a post')"), `path=${await pathname()} text=${(await bodyText()).slice(0, 120)}`);
    const tokenAfterReload = await evaluate("localStorage.getItem('token')");
    check('JWT persisted in localStorage', typeof tokenAfterReload === 'string' && tokenAfterReload.split('.').length === 3);

    // =====================================================================
    console.log('\n== Logout & wrong-password login ==');
    await clickText('Logout', 'button');
    check('Logout redirects to /login', await waitFor('logout redirect', "location.pathname === '/login'"), `path=${await pathname()}`);
    check('Token cleared on logout', (await evaluate("localStorage.getItem('token')")) === null);

    await setField('#email', userA.email);
    await setField('#password', 'DefinitelyWrong!');
    await clickText('Login', 'button[type="submit"]');
    check('Wrong password shows inline error', await waitFor('login error', "document.body.innerText.includes('Invalid email or password')"), `text=${(await bodyText()).slice(0, 200)}`);
    check('Stays on /login after failed login', (await pathname()) === '/login');
    check('No token stored after failed login', (await evaluate("localStorage.getItem('token')")) === null);
    await waitFor('login button re-enabled', "(() => { const b = document.querySelector('button[type=\"submit\"]'); return b && !b.disabled; })()");

    // =====================================================================
    console.log('\n== Login via UI ==');
    await setField('#email', userA.email);
    await setField('#password', userA.password);
    await clickText('Login', 'button[type="submit"]');
    check('Valid login redirects to /home', await waitFor('login redirect', "location.pathname === '/home' && document.body.innerText.includes('Start a post')"), `path=${await pathname()}`);
    check('Navbar shows authenticated links', await waitFor('navbar', "document.body.innerText.includes('My Profile') && document.body.innerText.includes('Saved')"));

    // =====================================================================
    console.log('\n== Profile editing ==');
    await navigate(`${BASE_URL}/profile`);
    await waitFor('profile load', "document.body.innerText.includes('Edit profile') && document.body.innerText.includes('About')");
    check('Profile page shows the logged-in user', (await bodyText()).includes(userA.name));
    await clickText('Edit profile');
    check('Edit profile modal opens', await waitFor('modal', "!!document.querySelector('textarea')"));
    await evaluate(`(() => {
      const modal = document.querySelector('.fixed.inset-0');
      const set = (el, value) => {
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const labels = [...modal.querySelectorAll('label')];
      const byLabel = (t) => labels.find((l) => l.textContent.includes(t))?.querySelector('input, textarea');
      set(byLabel('Bio'), 'QA engineer who loves testing');
      set(byLabel('Location'), 'Pune, India');
      set(byLabel('Company'), 'Quality Labs');
      set(byLabel('Skills'), 'React, Node.js, Playwright');
      modal.querySelector('button[type="submit"]').click();
    })()`);
    check('Profile save shows success toast', await waitFor('save toast', "document.body.innerText.includes('Profile updated successfully')"), `text=${(await bodyText()).slice(0, 200)}`);
    check('Updated bio and skills rendered', await waitFor('updated profile', "document.body.innerText.includes('QA engineer who loves testing') && document.body.innerText.includes('playwright')"));

    // =====================================================================
    console.log('\n== Search, connect & bookmark ==');
    await navigate(`${BASE_URL}/search`);
    await waitFor('search loaded', "document.body.innerText.includes('Find people')");
    check('Search lists partner user', await waitFor('bob listed', `document.body.innerText.includes(${JSON.stringify(userB.name)})`), `text=${(await bodyText()).slice(0, 300)}`);

    await setField('input[aria-label="Filter by skill"]', 'kubernetes');
    check('Skill filter finds partner user', await waitFor('skill filter', `document.body.innerText.includes(${JSON.stringify(userB.name)}) && document.body.innerText.includes('1 person found')`, 10000), `text=${(await bodyText()).slice(0, 300)}`);

    await setField('input[aria-label="Filter by skill"]', 'definitely-no-such-skill');
    check('Skill filter with no matches shows empty state', await waitFor('no results', "document.body.innerText.includes('No people found')", 6000));
    await setField('input[aria-label="Filter by skill"]', '');
    await waitFor('bob back', `document.body.innerText.includes(${JSON.stringify(userB.name)})`, 6000);

    check('Connect button clicked', await clickInCard(idB, 'connect'));
    check('Button changes to Request pending', await waitFor('pending', `(() => { const c = document.querySelector('a[href="/profile/${idB}"]').closest('.rounded-xl'); return c && c.innerText.includes('Request pending'); })()`), `card=${await evaluate(`document.querySelector('a[href="/profile/${idB}"]')?.closest('.rounded-xl')?.innerText`)}`);

    // Partner accepts the request via API
    const acceptRes = await fetch(`${BASE_URL}/api/users/accept/${(await (await fetch(`${BASE_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${tokenAfterReload}` } })).json()).user._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    check('Partner accepted connection request (API)', acceptRes.status === 200, `status=${acceptRes.status}`);

    await cdp.send('Page.reload');
    await waitFor('reload search', "document.readyState === 'complete' && document.body.innerText.includes('Find people') && document.body.innerText.includes('Browser Bob')");
    check('Connected state shown after acceptance', await waitFor('connected', `(() => { const c = document.querySelector('a[href="/profile/${idB}"]')?.closest('.rounded-xl'); return c && c.innerText.includes('Connected'); })()`), `card=${await evaluate(`document.querySelector('a[href="/profile/${idB}"]')?.closest('.rounded-xl')?.innerText`)}`);

    check('Save button clicked', await clickInCard(idB, 'save'));
    check('Card shows Saved state', await waitFor('saved', `(() => { const c = document.querySelector('a[href="/profile/${idB}"]')?.closest('.rounded-xl'); return c && c.innerText.includes('Saved'); })()`));
    await navigate(`${BASE_URL}/saved`);
    check('Saved page lists bookmarked profile', await waitFor('saved list', `document.body.innerText.includes(${JSON.stringify(userB.name)})`), `text=${(await bodyText()).slice(0, 300)}`);

    await navigate(`${BASE_URL}/profile/${idB}`);
    check('Public profile page loads partner details', await waitFor('public profile', `document.body.innerText.includes(${JSON.stringify(userB.name)}) && document.body.innerText.includes('Message')`));
    check('Public profile shows Connected state', (await bodyText()).includes('Connected'));

    // =====================================================================
    console.log('\n== Feed: create post, like, comment ==');
    await navigate(`${BASE_URL}/home`);
    await waitFor('feed ready', "document.body.innerText.includes('Start a post')");
    await clickText('Start a post');
    check('Create post modal opens', await waitFor('post modal', "!!document.querySelector('textarea[placeholder=\"What do you want to talk about?\"]')"));
    await setField('textarea[placeholder="What do you want to talk about?"]', `Hello from browser E2E ${stamp}`);
    await clickText('Post');
    check('New post appears in the feed', await waitFor('post appears', `document.body.innerText.includes('Hello from browser E2E ${stamp}')`), `text=${(await bodyText()).slice(0, 300)}`);
    check('Post modal closed after submit', !(await evaluate("!!document.querySelector('textarea[placeholder=\"What do you want to talk about?\"]')")));

    check('Like button clicked', await clickText('Like', 'button'));
    check('Post shows Liked state', await waitFor('liked', "[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Liked')"));
    await clickText('Comment', 'button');
    check('Comment input appears', await waitFor('comment input', "!!document.querySelector('input[placeholder=\"Add a comment\"]')"));
    await setField('input[placeholder="Add a comment"]', 'Automated comment');
    await evaluate("document.querySelector('input[placeholder=\"Add a comment\"]').closest('form').querySelector('button[type=\"submit\"]').click()");
    check('Comment appears under post', await waitFor('comment shown', "document.body.innerText.includes('Automated comment')"));

    // =====================================================================
    console.log('\n== Messaging ==');
    await navigate(`${BASE_URL}/messages?userId=${idB}`);
    await waitFor('messages ready', "document.body.innerText.includes('Messaging') && document.body.innerText.includes('Write a message...')");
    await setField('textarea[placeholder="Write a message..."]', `Hi Bob from E2E ${stamp}`);
    await clickText('Send', 'button');
    check('Sent message appears in chat', await waitFor('message bubble', `document.body.innerText.includes('Hi Bob from E2E ${stamp}')`), `text=${(await bodyText()).slice(0, 300)}`);

    // =====================================================================
    console.log('\n== Jobs ==');
    await navigate(`${BASE_URL}/jobs`);
    await waitFor('jobs ready', "document.body.innerText.includes('Post a job')");
    await clickText('+ Post a job');
    await waitFor('job modal', "!!document.querySelector('input[placeholder=\"Job title *\"]')");
    await setField('input[placeholder="Job title *"]', `QA Automation Engineer ${stamp}`);
    // Scope to the modal: the page search bar also has a "Location" input.
    await evaluate(`(() => {
      const modal = document.querySelector('.fixed.inset-0');
      const el = [...modal.querySelectorAll('input')].find((i) => i.placeholder === 'Location');
      if (!el) return false;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, 'Remote');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await setField('textarea[placeholder="Job description *"]', 'Test everything thoroughly.');
    await clickText('Post job');
    check('Posted job appears in list', await waitFor('job listed', `document.body.innerText.includes('QA Automation Engineer ${stamp}')`), `text=${(await bodyText()).slice(0, 300)}`);
    check('Job card click selects job', await evaluate(`(() => {
      const h3 = [...document.querySelectorAll('h3')].find((h) => h.textContent.includes(${JSON.stringify(bobJobTitle)}));
      if (!h3 || !h3.parentElement) return false;
      h3.parentElement.click();
      return true;
    })()`));
    check('Job details panel opens', await waitFor('job details', "document.body.innerText.includes('Work with the QA team on browser automation.')"));
    await clickText('Apply');
    check('Apply marks job as Applied', await waitFor('applied', "document.body.innerText.includes('Applied ✓')"), `text=${(await bodyText()).slice(0, 300)}`);
    await clickText('☆ Save');
    check('Save job marks it as Saved', await waitFor('job saved', "document.body.innerText.includes('★ Saved')"));

    // =====================================================================
    console.log('\n== Protected route after logout ==');
    await clickText('Logout', 'button');
    await waitFor('logout', "location.pathname === '/login'");
    await navigate(`${BASE_URL}/jobs`);
    check('Protected route redirects to /login after logout', await waitFor('redirect login', "location.pathname === '/login'"), `path=${await pathname()}`);

    // =====================================================================
    console.log('\n== Expired token handling ==');
    const me = await fetch(`${BASE_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${tokenAfterReload}` } }).then((r) => r.json());
    const expired = jwt.sign({ id: me.user._id }, JWT_SECRET, { expiresIn: -60 });
    await evaluate(`localStorage.setItem('token', ${JSON.stringify(expired)})`);
    await navigate(`${BASE_URL}/home`);
    check('Expired token redirects to /login', await waitFor('expired redirect', "location.pathname === '/login' && document.body.innerText.includes('Sign In')"), `path=${await pathname()}`);
    check('Expired token removed from localStorage', (await evaluate("localStorage.getItem('token')")) === null);
    await sleep(800);
    check('No login retry loop on /login', (await pathname()) === '/login');

    // =====================================================================
    console.log('\n== Mobile viewport (390x844) ==');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await setField('#email', userA.email);
    await setField('#password', userA.password);
    await clickText('Login', 'button[type="submit"]');
    await waitFor('mobile login', "location.pathname === '/home' && document.body.innerText.includes('Start a post')");
    const overflowHome = await evaluate('document.documentElement.scrollWidth - window.innerWidth');
    check('Mobile home has no horizontal overflow', overflowHome <= 1, `overflow=${overflowHome}px`);
    const menuBtn = await evaluate("!!document.querySelector('button[aria-label=\"Toggle navigation menu\"]')");
    check('Mobile menu button is visible', menuBtn);
    await evaluate("document.querySelector('button[aria-label=\"Toggle navigation menu\"]').click()");
    check('Mobile menu opens with nav links', await waitFor('mobile menu', "[...document.querySelectorAll('a')].some((a) => a.textContent.includes('My Profile') && a.offsetParent !== null)"));
    for (const [route, marker] of [['/search', 'Find people'], ['/profile', 'Edit profile'], ['/saved', 'Saved profiles'], ['/messages', 'Messaging'], ['/jobs', 'Post a job']]) {
      await navigate(`${BASE_URL}${route}`);
      await waitFor(`mobile ${route}`, `document.body.innerText.includes(${JSON.stringify(marker)})`);
      const overflow = await evaluate('document.documentElement.scrollWidth - window.innerWidth');
      check(`Mobile ${route} has no horizontal overflow`, overflow <= 1, `overflow=${overflow}px`);
    }
    await cdp.send('Emulation.clearDeviceMetricsOverride');

    // =====================================================================
    console.log('\n== Console / network health ==');
    const relevantConsoleErrors = consoleErrors.filter((e) => !e.includes('Download the React DevTools'));
    check('No uncaught page exceptions', pageErrors.length === 0, pageErrors.join(' | '));
    check('No browser console errors', relevantConsoleErrors.length === 0, relevantConsoleErrors.join(' | '));
    const unexpectedFailures = failedRequests.filter((r) => !r.includes('/api/auth/login') && !r.includes('/api/users/connect') && !r.includes('401') && !r.includes('400'));
    check('No unexpected failed network requests', unexpectedFailures.length === 0, unexpectedFailures.join(' | '));
  } finally {
    if (cdp) cdp.close();
    chrome.kill();
    await sleep(300);
    try {
      fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }

  console.log('\n========================================');
  console.log(`Browser E2E results: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('Failures:');
    failures.forEach((f) => console.log(` - ${f}`));
  }
  console.log('========================================');
  process.exit(failed > 0 ? 1 : 0);
};

run().catch((err) => {
  console.error('Browser E2E crashed:', err);
  process.exit(1);
});
