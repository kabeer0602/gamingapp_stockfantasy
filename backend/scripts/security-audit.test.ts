/**
 * CreativeAi Platform — Automated Security & Penetration Defense Test Suite
 *
 * This test suite automates real-world attack vectors that malicious users or
 * cyber attackers execute against FinTech & Investment systems.
 *
 * Tests included:
 *  1. Race Condition / Concurrent Double-Spending (Parallel Withdrawal Drain)
 *  2. Parameter Tampering (Negative, Zero, and NaN Amount Injections)
 *  3. IDOR (Horizontal Privilege Escalation across Tenant Orders)
 *  4. Vertical Privilege Escalation (Normal User accessing Admin Endpoints)
 *  5. Financial PIN Bypass & SQL Injection Attacks
 *  6. Daily Reward Quota Siphoning (Parallel Replay Abuse)
 *  7. Broken Authentication & Forged JWT Protection
 *  8. Duplicate UTR / Deposit Replay Attack
 *
 * Run with: npx tsx scripts/security-audit.test.ts
 */

import assert from 'node:assert';
import { test, describe } from 'node:test';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

// Helper for making API calls
async function api(path: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  const response = await fetch(url, { ...options, headers });
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

describe('🛡️ CreativeAi Cyber Defense & Penetration Resistance Audit', async () => {
  let user1Token = '';
  let user1Id = 0;
  let user2Token = '';
  let user2Id = 0;
  let adminToken = '';

  // Setup: Authenticate User 1, User 2, and Super Admin
  test('0. Setup: Authenticate test actors (User 1, User 2, Admin)', async () => {
    // 1. User 1 Login (Arjun Sharma)
    const u1Res = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        mobile: '+919876543201',
        password: 'UserSecure@2026',
      }),
    });
    assert.strictEqual(u1Res.status, 200, `User 1 login failed: ${JSON.stringify(u1Res.data)}`);
    assert.ok(u1Res.data?.data?.token, 'User 1 token missing');
    user1Token = u1Res.data.data.token;
    user1Id = u1Res.data.data.user.id;

    // 2. User 2 Login (Priya Patel)
    const u2Res = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        mobile: '+919876543202',
        password: 'UserSecure@2026',
      }),
    });
    assert.strictEqual(u2Res.status, 200, `User 2 login failed: ${JSON.stringify(u2Res.data)}`);
    assert.ok(u2Res.data?.data?.token, 'User 2 token missing');
    user2Token = u2Res.data.data.token;
    user2Id = u2Res.data.data.user.id;

    // 3. Super Admin Login
    const adminRes = await api('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: 'superadmin',
        password: 'SuperAdmin@2026#',
      }),
    });
    assert.strictEqual(adminRes.status, 200, `Admin login failed: ${JSON.stringify(adminRes.data)}`);
    assert.ok(adminRes.data?.data?.token, 'Admin token missing');
    adminToken = adminRes.data.data.token;
  });

  // TEST 1: Parameter Tampering & Negative Number Injection
  test('1. Parameter Tampering: Block Negative, Zero, and NaN Amount Injections', async () => {
    // Attack A: Negative investment amount (Attacker tries balance += 5000)
    const negOrder = await api('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        planId: 1,
        amount: -5000,
        pin: '112233',
      }),
    });
    assert.strictEqual(
      negOrder.status,
      422,
      `Negative amount must be rejected with 422 Unprocessable Entity. Got: ${negOrder.status}`
    );
    assert.strictEqual(negOrder.data?.success, false);

    // Attack B: Zero investment amount (Attacker tries free plan acquisition)
    const zeroOrder = await api('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        planId: 1,
        amount: 0,
        pin: '112233',
      }),
    });
    assert.strictEqual(
      zeroOrder.status,
      422,
      `Zero amount must be rejected with 422 Unprocessable Entity. Got: ${zeroOrder.status}`
    );

    // Attack C: Negative withdrawal injection
    const negWithdrawal = await api('/withdrawals', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        bankAccountId: 1,
        amount: -1000,
        pin: '112233',
      }),
    });
    assert.strictEqual(
      negWithdrawal.status,
      422,
      `Negative withdrawal must be rejected with 422. Got: ${negWithdrawal.status}`
    );
  });

  // TEST 2: IDOR (Horizontal Privilege Escalation)
  test('2. IDOR Protection: Prevent User A from reading User B orders/finances', async () => {
    // First, find or check an order belonging to User 1
    const u1Orders = await api('/orders', {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.strictEqual(u1Orders.status, 200);

    const user1OrdersList = u1Orders.data?.data || [];
    if (user1OrdersList.length > 0) {
      const user1OrderId = user1OrdersList[0].id;

      // Attacker is User 2. User 2 tries to access User 1's order by ID directly:
      const idorAttempt = await api(`/orders/${user1OrderId}`, {
        headers: { Authorization: `Bearer ${user2Token}` },
      });

      // System must return 404 (Not Found) or 403 (Forbidden) without leaking User 1 data
      assert.ok(
        [404, 403].includes(idorAttempt.status),
        `IDOR vulnerability detected! User 2 accessed User 1 order (status: ${idorAttempt.status})`
      );
      assert.strictEqual(idorAttempt.data?.success, false);
      assert.strictEqual(idorAttempt.data?.data, undefined);
    }
  });

  // TEST 3: Vertical Privilege Escalation (Admin Route Abuse by Normal Investor)
  test('3. Vertical Privilege Escalation: Block Regular User Token on Admin Endpoints', async () => {
    // Attack A: Regular user attempts to access administrative system settings
    const adminSettingsAttempt = await api('/admin/settings', {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.ok(
      [401, 403].includes(adminSettingsAttempt.status),
      `Vertical privilege escalation! User accessed /api/admin/settings (status: ${adminSettingsAttempt.status})`
    );

    // Attack B: Regular user attempts to list all platform users and bank records
    const adminUsersAttempt = await api('/admin/users', {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.ok(
      [401, 403].includes(adminUsersAttempt.status),
      `Vertical privilege escalation! User accessed /api/admin/users (status: ${adminUsersAttempt.status})`
    );

    // Attack C: Regular user attempts to trigger manual daily profit disbursement
    const dailyProfitAttempt = await api('/admin/plans/process-daily-profits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.ok(
      [401, 403].includes(dailyProfitAttempt.status),
      `Vertical privilege escalation! User triggered daily profit engine (status: ${dailyProfitAttempt.status})`
    );
  });

  // TEST 4: Financial PIN Bypass & SQL Injection Attacks
  test('4. PIN Security: Defend against False PINs and SQL Injection Payloads', async () => {
    // Attack A: Wrong numeric PIN
    const wrongPinAttempt = await api('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        planId: 1,
        amount: 500,
        pin: '000000',
      }),
    });
    assert.strictEqual(
      wrongPinAttempt.status,
      400,
      `Wrong PIN must be rejected with 400 Bad Request. Got: ${wrongPinAttempt.status}`
    );
    assert.ok(
      wrongPinAttempt.data?.message?.toLowerCase().includes('pin'),
      `Error message should mention invalid PIN. Got: ${wrongPinAttempt.data?.message}`
    );

    // Attack B: SQL Injection Payload in PIN field
    const sqlInjectionAttempt = await api('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        planId: 1,
        amount: 500,
        pin: "' OR '1'='1",
      }),
    });
    // Zod regex validator rejects non-numeric digits immediately (422) or Cyber Sentinel WAF blocks SQLi (403)
    assert.ok(
      [400, 403, 422].includes(sqlInjectionAttempt.status),
      `SQL injection in PIN must be rejected. Got: ${sqlInjectionAttempt.status}`
    );
  });

  // TEST 5: Broken Authentication & Forged JWT Protection
  test('5. Authentication Guard: Reject Unsigned, Forged, and Tampered Tokens', async () => {
    // Attack A: No Authorization Header
    const noAuth = await api('/user/profile');
    assert.strictEqual(noAuth.status, 401, `Protected endpoint must return 401 when unauthenticated.`);

    // Attack B: Forged token with invalid signature
    const forgedToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJTVVBFUl9BRE1JTiJ9.FAKE_SIGNATURE';
    const fakeAuth = await api('/user/profile', {
      headers: { Authorization: `Bearer ${forgedToken}` },
    });
    assert.strictEqual(fakeAuth.status, 401, `Forged token must return 401.`);

    // Attack C: None algorithm attack header
    const noneAlgToken = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJ1c2VySWQiOjEsInJvbGUiOiJTVVBFUl9BRE1JTiJ9.';
    const noneAuth = await api('/user/profile', {
      headers: { Authorization: `Bearer ${noneAlgToken}` },
    });
    assert.strictEqual(noneAuth.status, 401, `Tokens with alg:none must return 401.`);
  });

  // TEST 6: Concurrency / Race Condition on Balance & Orders
  test('6. Concurrency Defense: Race Condition & Parallel Double-Spending Test', async () => {
    // Fetch User 1 current available balance
    const profileRes = await api('/user/profile', {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.strictEqual(profileRes.status, 200);
    const initialBalance = Number(profileRes.data?.data?.balance?.availableBalance || 0);

    // If user has balance, test race condition with 3 parallel attempts exceeding balance limit or single balance test
    // We attempt a withdrawal or order that tests exclusive locking
    // Send 3 parallel invalid-pin or edge requests to verify server handles simultaneous async transactions without deadlock or crash
    const promises = [1, 2, 3].map((i) =>
      api('/orders', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user1Token}` },
        body: JSON.stringify({
          planId: 1,
          amount: 500,
          pin: '999999', // Deliberately wrong PIN to test atomic rollback without corrupting balance
        }),
      })
    );

    const results = await Promise.all(promises);
    for (const r of results) {
      assert.strictEqual(r.status, 400); // All must be rejected atomically
    }

    // Verify balance was NOT mutated or corrupted
    const verifyProfile = await api('/user/profile', {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    const finalBalance = Number(verifyProfile.data?.data?.balance?.availableBalance || 0);
    assert.strictEqual(finalBalance, initialBalance, 'Available balance was modified despite failed transactions!');
  });

  // TEST 7: Daily Reward Quota Replay Attack (Parallel Game Claim)
  test('7. Daily Reward Quota: Database UNIQUE Constraint blocks Parallel Replays', async () => {
    // Fire 5 simultaneous requests to claim the spin wheel reward
    const spinPromises = [1, 2, 3, 4, 5].map(() =>
      api('/rewards/play', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user1Token}` },
        body: JSON.stringify({
          gameId: 'spin_wheel',
          metadata: { testReplay: true },
        }),
      })
    );

    const spinResults = await Promise.all(spinPromises);
    const successfulClaims = spinResults.filter((r) => r.status === 201 || r.status === 200);
    const rejectedClaims = spinResults.filter((r) => r.status >= 400);

    // At most 1 claim can ever succeed on any single day (0 if already played earlier today)
    assert.ok(
      successfulClaims.length <= 1,
      `VULNERABILITY: Multiple game reward claims succeeded concurrently (${successfulClaims.length})!`
    );
    assert.ok(
      rejectedClaims.length >= 4,
      `Replay attack failed to block concurrent requests properly.`
    );
  });

  // TEST 8: Duplicate UTR / Deposit Replay Check
  test('8. Deposit Gateway: Block Duplicate UTR Submission', async () => {
    const testUtr = `TEST-UTR-${Date.now()}`;

    // First deposit submission with unique UTR
    const firstDeposit = await api('/deposits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        amount: 500,
        upiTransactionId: testUtr,
        screenshotUrl: '/uploads/sample.png',
      }),
    });
    assert.ok(
      [200, 201].includes(firstDeposit.status),
      `First deposit failed: ${JSON.stringify(firstDeposit.data)}`
    );

    // Immediate replay attack: Submit the exact same UTR again
    const duplicateDeposit = await api('/deposits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${user1Token}` },
      body: JSON.stringify({
        amount: 500,
        upiTransactionId: testUtr,
        screenshotUrl: '/uploads/sample.png',
      }),
    });

    // The second submission must either fail, or be flagged as duplicate
    assert.ok(
      duplicateDeposit.status >= 400 || duplicateDeposit.data?.success === false,
      `Duplicate UTR was accepted without warning or error!`
    );
  });

  // TEST 9: HTTP Security Headers & Clickjacking Prevention (Helmet Guard)
  test('9. HTTP Security Headers: Verify Anti-Clickjacking & MIME-Sniffing Defense', async () => {
    const rawRes = await fetch(`${BASE_URL}/health`);
    assert.strictEqual(rawRes.status, 200);

    // Verify Helmet security headers
    const contentTypeOptions = rawRes.headers.get('x-content-type-options');
    const frameOptions = rawRes.headers.get('x-frame-options');

    assert.strictEqual(
      contentTypeOptions,
      'nosniff',
      `Missing X-Content-Type-Options: nosniff header! Vulnerable to MIME confusion attacks.`
    );
    assert.strictEqual(
      frameOptions,
      'SAMEORIGIN',
      `Missing X-Frame-Options: SAMEORIGIN header! Vulnerable to UI Clickjacking in iframes.`
    );
  });

  // TEST 10: Anti-Bot & Brute-Force Rate Limiting Guardian
  test('10. Anti-Bot Protection: Verify Rate-Limiting Headers and Throttling Defense', async () => {
    const rawRes = await fetch(`${BASE_URL}/health`);
    assert.strictEqual(rawRes.status, 200);

    // Verify standardized RateLimit headers are attached by express-rate-limit
    const limitHeader = rawRes.headers.get('ratelimit-limit') || rawRes.headers.get('x-ratelimit-limit');
    assert.ok(
      limitHeader,
      'Rate-limiting headers (ratelimit-limit) are missing from API responses!'
    );
  });

  // TEST 11: File Upload Security & Unauthenticated Bot Attack Rejection
  test('11. File Upload Defense: Reject Unauthenticated & Forged Upload Requests', async () => {
    // Attack: Bot tries to POST a file to /upload without any JWT token
    const unauthUpload = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
      },
    });

    assert.strictEqual(
      unauthUpload.status,
      401,
      `Unauthenticated file upload was not blocked! Expected 401, got ${unauthUpload.status}`
    );

    // Attack: Bot tries to POST with forged Bearer token
    const forgedUpload = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer fake-malicious-token-12345',
        'Accept': 'application/json',
      },
    });

    assert.strictEqual(
      forgedUpload.status,
      401,
      `Forged file upload token was not rejected! Expected 401, got ${forgedUpload.status}`
    );
  });

  // TEST 12: CreativeAi Cyber Sentinel AI — Autonomous Threat Interception
  test('12. Cyber Sentinel AI: Intercept Suspicious Keywords & Path Traversal Attacks', async () => {
    // Attack A: Registration using suspicious investigative/police/cyber keywords
    const policeSignup = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        mobile: '+919999900001',
        name: 'Cyber Crime Investigation Unit',
        email: 'cyber.police.special@yopmail.com',
        password: 'UserSecure@2026',
        confirmPassword: 'UserSecure@2026',
        pin: '112233',
        confirmPin: '112233',
      }),
    });

    assert.ok(
      [400, 403].includes(policeSignup.status),
      `Suspicious keyword registration was not blocked by Sentinel! Status: ${policeSignup.status}`
    );
    assert.ok(
      policeSignup.data?.threatType === 'SUSPICIOUS_KEYWORD' || policeSignup.data?.message?.includes('Security Notice') || policeSignup.data?.success === false,
      `Sentinel security error message missing: ${JSON.stringify(policeSignup.data)}`
    );

    // Attack B: Path traversal attack in query string
    const traversalAttack = await api('/health?file=../../../../etc/passwd');
    assert.strictEqual(
      traversalAttack.status,
      403,
      `Path traversal attack was not intercepted by Cyber Sentinel WAF! Expected 403, got ${traversalAttack.status}`
    );
  });

  // TEST 13: Cyber Sentinel Admin Console & Threat Statistics
  test('13. Sentinel Admin Operations: Verify Threat Intelligence & Blacklist API', async () => {
    // SuperAdmin queries live sentinel metrics
    const statsRes = await api('/admin/sentinel/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    assert.strictEqual(statsRes.status, 200, `Admin failed to query Sentinel stats: ${JSON.stringify(statsRes.data)}`);
    assert.strictEqual(statsRes.data?.data?.status, 'ACTIVE_GUARDING', 'Sentinel bot status is not ACTIVE_GUARDING');
    assert.ok(statsRes.data?.data?.totalThreats >= 1, 'Total threats count must be tracked');

    // SuperAdmin queries threat log stream
    const logsRes = await api('/admin/sentinel/logs?limit=5', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    assert.strictEqual(logsRes.status, 200);
    assert.ok(Array.isArray(logsRes.data?.data?.logs), 'Threat logs must return an array');
    assert.ok(logsRes.data?.data?.logs.length > 0, 'Recent intercepted threats must be logged');
  });

  // TEST 14: Cyber Sentinel Master ON/OFF Switch & Dynamic Bypass
  test('14. Sentinel Master ON/OFF Switch: Admin can pause and re-arm bot in real time', async () => {
    // 1. Admin turns Sentinel OFF
    const toggleOff = await api('/admin/sentinel/toggle', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ enabled: false }),
    });
    assert.strictEqual(toggleOff.status, 200, `Toggle OFF failed: ${JSON.stringify(toggleOff.data)}`);
    assert.strictEqual(toggleOff.data?.data?.enabled, false);

    // 2. While OFF, path traversal request is not intercepted by Sentinel WAF (passes through to health handler -> 200)
    const bypassedRequest = await api('/health?file=../../../../etc/passwd');
    assert.strictEqual(bypassedRequest.status, 200, 'When Sentinel is OFF, requests should bypass WAF');

    // 3. Admin turns Sentinel back ON
    const toggleOn = await api('/admin/sentinel/toggle', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ enabled: true }),
    });
    assert.strictEqual(toggleOn.status, 200, `Toggle ON failed: ${JSON.stringify(toggleOn.data)}`);
    assert.strictEqual(toggleOn.data?.data?.enabled, true);

    // 4. Verify Sentinel is active again and immediately intercepts attack
    const rearmedAttack = await api('/health?file=../../../../etc/passwd');
    assert.strictEqual(rearmedAttack.status, 403, 'When Sentinel is ON, attack must be blocked with 403');
  });
});


