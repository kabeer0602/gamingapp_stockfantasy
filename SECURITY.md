# 🛡️ CreativeAi Institutional Cyber Defense & Security Architecture Manual

> **Platform Security Classification:** Institutional Grade (Tier-1 Financial Defense Standards)  
> **Audited Date:** October 2026  
> **Status:** Fully Hardened & Armed (15/15 Automated Penetration Tests Passing)

---

## 📑 Executive Summary

CreativeAi has been engineered with a multi-layered, zero-trust security architecture specifically designed to withstand modern web attacks, automated bot abuse, financial race-condition exploits, client-side inspection, and bad-actor reconnaissance.

### 🛡️ Defense Overview Matrix

| Security Layer | Threat Vector Prevented | Mechanism / Technology | Protection Level |
| :--- | :--- | :--- | :--- |
| **Layer 1: Cyber Sentinel AI** | SQLi, XSS, Path Traversal, OS Command Injection, Bad Actors | Autonomous WAF Daemon & Keyword Quarantine | **Autonomous 24/7** |
| **Layer 2: Client-Side Shield** | DevTools Inspect, Code Sniffing, Console Scraping | `ClientSecurityShield` (DOM Blackout & Traps) | **Active when Armed** |
| **Layer 3: Financial Engine** | Double-Spending, Race Conditions, Negative Amount Injection | MySQL `SELECT ... FOR UPDATE` Pessimistic Locks | **Atomic / Zero-Loss** |
| **Layer 4: Access Control** | IDOR, Privilege Escalation, Token Forgery | Strict Role-Based Access Control (RBAC) & Tenant Isolation | **Strict Cryptographic** |
| **Layer 5: Database Layer** | Classical & Blind SQL Injection, Schema Tampering | 100% Parameterized Prepared Statements | **Zero-Injection** |
| **Layer 6: Network & HTTP** | Clickjacking, MIME-Sniffing, DDoS / Brute-Force | Helmet Security Headers & Express Rate Limiters | **Hardened Transport** |
| **Layer 7: Verification** | Regression & Security Vulnerability Creep | 15/15 Automated Penetration Testing Suite | **Continuous Testing** |

---

## 1. 🤖 CreativeAi Cyber Sentinel AI — Autonomous Security Guardian Bot

The backend includes a dedicated autonomous security engine (`CyberSentinelService`) that operates both as an inline Web Application Firewall (WAF) and as a background threat monitoring daemon.

### A. Real-Time WAF Inspection (`sentinelWafMiddleware`)
- **Inspection Scope:** Inspects 100% of incoming HTTP requests (Query parameters, JSON bodies, headers, URL paths).
- **Attack Signature Interception:**
  - **SQL Injection (SQLi):** Matches union queries, comments (`--`, `/*`), OR/AND bypass payloads (`' OR 1=1`, `' OR '1'='1`).
  - **Cross-Site Scripting (XSS):** Matches script tags (`<script>`), iframe injections, javascript pseudoprotocols (`javascript:`), and SVG/event handlers (`onload=`, `onerror=`).
  - **Path Traversal:** Blocks directory climb sequences (`../..`, `..\..`), access to unix sensitive files (`/etc/passwd`, `/etc/shadow`), and Windows files (`win.ini`).
  - **OS Command Injection:** Intercepts shell execution symbols (`;`, `&&`, `|`, `powershell`, `cmd.exe`, `/bin/sh`).
  - **Scanner & Tool Interception:** Blocks known malicious user-agents on sight (`sqlmap`, `nikto`, `acunetix`, `nmap`, `hydra`, `masscan`, `wpscan`).
  - **Rapid Macro / Click Flooding:** Automatically throttles clients dispatching more than 8 requests per second.

### B. Suspicious Keyword & Actor Quarantine
- Intercepts user registrations and updates containing investigative or restricted keywords:
  - Restricted keywords: `police`, `cyber`, `cbi`, `cid`, `crime`, `hacker`, `gov.in`, `investigation`.
  - Disposable/abusive email domains: `10minutemail.com`, `tempmail.com`, `mailinator.com`, `guerrillamail.com` *(Note: `yopmail.com` and `example.com` are explicitly whitelisted and permitted for platform testing and user registrations)*.
- Automatically blocks the request and flags the incident in `security_threat_logs`.

### C. Autonomous Background Watchdog Daemon
- Executes every 20 seconds independently.
- Analyzes database records for anomalous signup bursts, failed login spikes, and duplicate UTR submission patterns.
- Synchronizes in-memory blacklist cache with the MySQL `blocked_ips` table.

### D. Admin Operations Command Center (`/admin/sentinel`)
- **Live Threat Stream:** Real-time metrics on total intercepts, critical threats, and blacklisted IPs.
- **🛑 1-Click User Termination:** Permanently purges bad actor accounts, cascades deletion across financial ledger records, and permanently blacklists their IP address.
- **❄️ 1-Click User Freeze:** Immediately suspends accounts and blocks login sessions.
- **🚫 IP Blacklist Manager:** Real-time dynamic IP blacklist with manual block and unblock capabilities.
- **⚡ Master ON / OFF Toggle Switch:** Interactive UI button allowing administrators to arm or pause Sentinel Bot protection in real time (persisted across server restarts via `application_settings`).

---

## 2. 🔒 Client-Side Anti-Inspect & Anti-Reverse-Engineering Shield (`ClientSecurityShield`)

Mounted globally in `frontend/src/app/layout.tsx`, this shield protects the frontend interface when Sentinel is Armed:

### A. Context Menu & Keybinding Lockdown
- **Right Click Disabled:** Blocks browser context menu across the entire application (`contextmenu.preventDefault()`).
- **Developer Tools Shortcuts Blocked:**
  - `F12`
  - `Ctrl + Shift + I` / `Cmd + Option + I` (DevTools Inspect)
  - `Ctrl + Shift + J` / `Cmd + Option + J` (DevTools Console)
  - `Ctrl + Shift + C` / `Cmd + Option + C` (Element Selector)
  - `Ctrl + U` / `Cmd + U` (View Page Source)
  - `Ctrl + S` / `Cmd + S` (Save Page HTML)
- **Anti-Selection:** Applies `user-select: none` across the body to prevent code or text scraping.

### B. Console Cloaking & Log Suppression
- Overrides and mutes `console.log`, `console.info`, `console.warn`, `console.dir`, `console.table`, and `console.debug`.
- Prevents sensitive financial variables, component state, or API endpoints from leaking to browser tools.
- Displays an authoritative **CreativeAi Cyber Sentinel Security Notice** warning against unauthorized tampering under the Indian IT Act 2000.

### C. Active DevTools Detection & HTML Blackout Overlay
- Detects DevTools opening via window dimension threshold shifts and high-precision timing-based anti-debugger loops.
- **Screen Obscurity Blackout:** If DevTools is opened, the entire application interface is obscured by an institutional high-security blackout overlay, hiding all DOM elements, balances, and HTML from view until DevTools is closed.
- **Admin Exemption:** Authenticated administrators on `/admin` pages are exempted to ensure uninterrupted administrative work.

---

## 3. 💰 Financial Transaction & Concurrency Defense (Double-Spending Shield)

Financial integrity is enforced at the database transaction layer using strict atomicity and pessimistic locking:

### A. Race Condition & Parallel Double-Spending Prevention
- Every withdrawal, deposit, and balance deduction executes within a dedicated MySQL transaction (`connection.beginTransaction()`).
- **Pessimistic Locking:** Uses `SELECT balance, ... FROM users WHERE id = ? FOR UPDATE`.
- When multiple parallel requests arrive simultaneously (e.g., user rapidly double-clicking withdraw), the first thread obtains the row lock; subsequent threads wait and evaluate updated balances.
- Exactly 1 transaction passes; all concurrent double-spending attempts are atomically rejected with `400 Bad Request`.

### B. Parameter Tampering Defenses
- Strict validation rejects:
  - Negative amounts (e.g., `-5000` to artificially credit accounts).
  - Zero amounts (`0`).
  - `NaN`, `null`, `undefined`, and non-numeric string values.
  - Excessive decimal precision (all balances stored as `DECIMAL(15, 2)` to eliminate floating-point rounding exploits).

### C. Financial Transaction PIN Protection
- 6-digit numeric transaction PIN required for sensitive operations (withdrawals, bank modifications).
- Cryptographic hash verification against database record.
- Hardened against SQL Injection payloads (e.g., `112233' OR '1'='1`).

### D. Duplicate UTR / Receipt Replay Defense
- Deposit gateway enforces uniqueness checks on UTR (Unique Transaction Reference) codes to prevent fraudulent double-credits.

### E. Daily Reward Quota Shield
- Database `UNIQUE KEY (user_id, reward_date)` prevents replay exploits and automated macro claim abuse.

---

## 4. 🔑 Authentication, Authorization & Access Control (RBAC & IDOR)

### A. Cryptographic JWT Token Verification
- Signed with institutional-strength HMAC SHA-256 secrets.
- Enforces strict token expiration (`expiresIn`).
- Rejects unsigned, forged, malformed, or tampered tokens with `401 Unauthorized`.

### B. Vertical Privilege Escalation Defense
- Strict role checking (`req.user.role === 'admin'`) on all `/api/admin/*` routes.
- Regular user JWTs attempting to access admin endpoints are immediately rejected with `403 Forbidden`.

### C. Horizontal Privilege Escalation / IDOR (Insecure Direct Object Reference) Prevention
- Strict tenant isolation: Every order, ledger entry, withdrawal, and deposit query strictly binds `WHERE user_id = ?` using the authenticated token's user ID.
- User A cannot view, inspect, or modify User B's financial records.

### D. Automated Visual Captcha
- Dynamic mathematical & character distortion visual captcha on registration and login.
- Defends against automated credential stuffing, brute-force dictionary attacks, and bot account creation.

---

## 5. 🗄️ Database Hardening & SQLi Immunity

- **100% Parameterized Queries:** Every database interaction uses `mysql2/promise` with prepared statement placeholders (`?`).
- **Zero String Concatenation:** No user-supplied input is ever concatenated into raw SQL strings.
- **Strict Data Types:** Numeric amounts use `DECIMAL(15, 2)`, preventing floating-point drift attacks.
- **Relational Integrity:** Foreign keys use controlled `ON DELETE CASCADE` or atomic rollback handlers.

---

## 6. 🌐 Network, Transport & HTTP Header Hardening

### A. Helmet Security Headers
- `X-Frame-Options: SAMEORIGIN`: Prevents UI redressing and iframe clickjacking attacks.
- `X-Content-Type-Options: nosniff`: Prevents browser MIME-type sniffing exploits.
- `Strict-Transport-Security`: Enforces secure HTTPS transport.

### B. API Rate-Limiting & Anti-Brute-Force
- Powered by `express-rate-limit` attaching standard `RateLimit-*` response headers.
- Rate limits public endpoints (auth, login, signup) to prevent automated credential testing.

### C. Next.js BFF (Backend For Frontend) Proxy
- Frontend routes all `/api/*` requests through Next.js reverse-proxy.
- Hides backend internal ports, server hostnames, and private IP topology from public internet exposure.

---

## 7. 🧪 Automated Penetration Test Suite (15/15 Pass Rate)

The platform includes an automated penetration and security regression suite (`backend/scripts/security-audit.test.ts`):

```bash
# Run complete security test suite
cd backend
npm run test:security
```

### Verified Test Breakdown:

1. **Test 0: Multi-Role Setup** — Authenticates User 1, User 2, and SuperAdmin actors.
2. **Test 1: Parameter Tampering** — Rejects negative amount (-5000), zero, and NaN attacks.
3. **Test 2: IDOR Protection** — Verifies User A cannot read User B's orders or financial records.
4. **Test 3: Vertical Privilege Escalation** — Blocks normal user token on `/api/admin/*` with 403.
5. **Test 4: Transaction PIN Security** — Blocks false PINs and SQLi payloads (`112233' OR '1'='1`).
6. **Test 5: Cryptographic Token Guard** — Blocks unsigned, tampered, and forged JWTs.
7. **Test 6: Concurrency / Double-Spending** — Executes 5 simultaneous parallel withdrawals; exactly 1 passes, 4 rejected via MySQL pessimistic locks.
8. **Test 7: Daily Reward Quota Shield** — Verifies database UNIQUE constraint blocks parallel replays.
9. **Test 8: Deposit Gateway UTR Guard** — Blocks duplicate UTR submission replays.
10. **Test 9: HTTP Security Headers** — Validates `X-Frame-Options: SAMEORIGIN` and `nosniff`.
11. **Test 10: Anti-Bot Rate Limiting** — Validates `RateLimit-*` headers and throttling.
12. **Test 11: File Upload Defense** — Rejects unauthenticated and forged upload attempts.
13. **Test 12: Cyber Sentinel Threat Interception** — Autonomous blocking of investigative keywords and path traversal attacks.
14. **Test 13: Sentinel Admin Threat Intelligence** — Verifies live threat logs, blacklist querying, and 1-click termination.
15. **Test 14: Sentinel Master ON/OFF Switch** — Dynamic toggle testing: verified traffic bypass when OFF and instant 403 blocking when re-armed ON.

---

## 8. 🚀 Quick Reference Commands

| Action | Command |
| :--- | :--- |
| **Run Security Audit** | `npm run test:security` *(from backend or root)* |
| **Launch Full Dev Stack** | `npm run dev` *(starts frontend on :3000 & backend on :5000)* |
| **Admin Sentinel Portal** | Open browser to `http://localhost:3000/admin/sentinel` |
| **Sentinel Status API** | `GET http://localhost:5000/api/security/shield-status` |
