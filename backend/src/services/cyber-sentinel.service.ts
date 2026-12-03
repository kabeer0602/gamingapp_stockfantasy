import { Request } from 'express';
import { execute, query, queryOne } from '../config/db.js';
import { randomUUID } from 'crypto';
import { RowDataPacket } from 'mysql2';

export interface ThreatLog {
  id: number;
  uuid: string;
  ip_address: string;
  user_id: number | null;
  user_identifier: string | null;
  threat_type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  endpoint: string;
  method: string;
  offending_payload: string | null;
  user_agent: string | null;
  action_taken: 'FLAGGED' | 'BLOCKED_IP' | 'USER_SUSPENDED' | 'USER_TERMINATED';
  is_resolved: boolean;
  created_at: string;
}

// Regex patterns for automated attack detection
const SQLI_PATTERNS = [
  /\b(union\s+select|union\s+all\s+select)\b/i,
  /\b(select\s+.*\s+from\s+information_schema)\b/i,
  /\b(insert\s+into\s+.*\s+values|update\s+.*\s+set|delete\s+from\s+)\b/i,
  /\b(drop\s+table|truncate\s+table|alter\s+table)\b/i,
  /\b(sleep\s*\(\s*\d+\s*\)|benchmark\s*\(\s*\d+\s*,\s*.*\))\b/i,
  /\b(or\s+['"]?1['"]?\s*=\s*['"]?1|and\s+['"]?1['"]?\s*=\s*['"]?1)\b/i,
  /('--|;\s*--|\/\*|\*\/)/i,
];

const XSS_PATTERNS = [
  /<script\b[^>]*>([\s\S]*?)<\/script>/i,
  /<script\b[^>]*>/i,
  /javascript:[^\s]*/i,
  /onerror\s*=\s*['"]?[^'"]*['"]?/i,
  /onload\s*=\s*['"]?[^'"]*['"]?/i,
  /eval\s*\([^\)]*\)/i,
  /<img\b[^>]*onerror/i,
  /<iframe\b[^>]*>/i,
];

const PATH_TRAVERSAL_PATTERNS = [
  /(\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e\/|\/etc\/passwd|\/etc\/shadow|win\.ini|boot\.ini)/i,
];

const COMMAND_INJECTION_PATTERNS = [
  /(;\s*rm\s+-rf|;\s*cat\s+\/etc|\|\s*bash|\|\s*sh|cmd\.exe|powershell\.exe)/i,
];

const SUSPICIOUS_KEYWORDS = [
  /\b(police|cyber|cbi|cid|crime|cop|hacker|exploit|investigator|disposable|honeypot)\b/i,
  /@(10minutemail|tempmail|guerrillamail|mailinator|temp-mail|trashmail)\./i,
];

const SUSPICIOUS_BOT_AGENTS = [
  /\b(sqlmap|nikto|acunetix|masscan|wpscan|dirbuster|gobuster|havij)\b/i,
];

export class CyberSentinelService {
  private static blockedIpsCache: Set<string> = new Set();
  private static requestRateTracker: Map<string, { count: number; windowStart: number }> = new Map();
  private static isEnabled = true;
  private static isInitialized = false;
  private static daemonInterval: NodeJS.Timeout | null = null;

  static getIsEnabled(): boolean {
    return this.isEnabled;
  }

  static async setEnabled(state: boolean): Promise<boolean> {
    this.isEnabled = state;
    try {
      await execute(
        `INSERT INTO application_settings (setting_key, setting_value, category, description, is_public)
         VALUES ('sentinel_bot_enabled', ?, 'security', 'Master Switch for CreativeAi Cyber Sentinel AI Bot', 0)
         ON DUPLICATE KEY UPDATE setting_value = ?`,
        [String(state), String(state)]
      );
    } catch (err) {
      console.error('[SENTINEL-AI] Failed to persist toggle setting:', err);
    }
    console.log(`[SENTINEL-AI] ⚡ Master Switch: ${state ? 'ARMED & ON' : 'PAUSED & OFF'}`);
    return this.isEnabled;
  }

  /**
   * Initialize Sentinel database tables and load in-memory IP blacklist
   */
  static async initialize(): Promise<void> {
    try {
      // 1. Ensure security_threat_logs table exists
      await execute(`
        CREATE TABLE IF NOT EXISTS security_threat_logs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          uuid VARCHAR(36) NOT NULL UNIQUE,
          ip_address VARCHAR(45) NOT NULL,
          user_id INT NULL,
          user_identifier VARCHAR(100) NULL,
          threat_type VARCHAR(50) NOT NULL,
          severity ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'HIGH',
          endpoint VARCHAR(255) NOT NULL,
          method VARCHAR(10) NOT NULL,
          offending_payload TEXT NULL,
          user_agent VARCHAR(500) NULL,
          action_taken ENUM('FLAGGED', 'BLOCKED_IP', 'USER_SUSPENDED', 'USER_TERMINATED') NOT NULL DEFAULT 'FLAGGED',
          is_resolved BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_threat_ip (ip_address),
          INDEX idx_threat_user (user_id),
          INDEX idx_threat_type (threat_type),
          INDEX idx_threat_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // 2. Ensure blocked_ips table exists
      await execute(`
        CREATE TABLE IF NOT EXISTS blocked_ips (
          id INT AUTO_INCREMENT PRIMARY KEY,
          ip_address VARCHAR(45) NOT NULL UNIQUE,
          reason VARCHAR(255) NOT NULL,
          threat_count INT DEFAULT 1,
          blocked_by VARCHAR(50) DEFAULT 'SENTINEL_AI',
          blocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          expires_at TIMESTAMP NULL,
          INDEX idx_blocked_ip (ip_address)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // Load persistent toggle state from application_settings
      const setting = await queryOne<RowDataPacket>(
        `SELECT setting_value FROM application_settings WHERE setting_key = 'sentinel_bot_enabled'`
      );
      if (setting && setting.setting_value !== undefined) {
        this.isEnabled = setting.setting_value === 'true';
      }

      // Clean any accidental loopback blocks
      await execute(`DELETE FROM blocked_ips WHERE ip_address IN ('127.0.0.1', '::1', '::ffff:127.0.0.1', 'localhost')`);

      // Restore any legit accounts using @yopmail.com or @example.com
      await execute(`
        UPDATE users 
        SET account_status = 'ACTIVE' 
        WHERE account_status = 'SUSPENDED' 
          AND (email LIKE '%@yopmail.com' OR email LIKE '%@example.com' OR email LIKE '%@yopmail.%')
          AND NOT (LOWER(name) LIKE '%police%' OR LOWER(name) LIKE '%cyber%' OR LOWER(email) LIKE '%police%' OR LOWER(email) LIKE '%crime%')
      `);

      // 3. Sync memory cache with blocked_ips
      const rows = (await query('SELECT ip_address FROM blocked_ips')) as any[];
      this.blockedIpsCache.clear();
      for (const r of rows) {
        if (r.ip_address !== '127.0.0.1' && r.ip_address !== '::1' && !r.ip_address.includes('127.0.0.1')) {
          this.blockedIpsCache.add(r.ip_address);
        }
      }

      this.isInitialized = true;
      console.log(`[SENTINEL-AI] 🛡️ CreativeAi Cyber Sentinel initialized (${this.isEnabled ? 'ARMED' : 'STANDBY'}). ${this.blockedIpsCache.size} IPs in dynamic blacklist.`);
    } catch (err) {
      console.error('[SENTINEL-AI] ⚠️ Failed to initialize tables:', err);
    }
  }

  /**
   * Start Autonomous Sentinel Daemon (Runs automatically with npm run dev)
   */
  static startSentinelDaemon(): void {
    if (this.daemonInterval) return;

    console.log('[SENTINEL-AI] 🚀 Autonomous Threat Monitoring Daemon activated.');

    // Run every 20 seconds
    this.daemonInterval = setInterval(async () => {
      try {
        await this.runAutonomousWatchdogScan();
      } catch (err) {
        console.error('[SENTINEL-AI] Daemon scan cycle error:', err);
      }
    }, 20000);
  }

  /**
   * Background scan: Detects suspicious accounts, keyword misuse, and unresolved threats
   */
  private static async runAutonomousWatchdogScan(): Promise<void> {
    if (!this.isEnabled) {
      return;
    }
    try {
      // 1. Scan for newly registered users with high-risk suspicious keywords in name/email
      const suspiciousUsers = (await query<RowDataPacket>(`
        SELECT id, name, email, mobile, account_status
        FROM users
        WHERE account_status = 'ACTIVE'
          AND (
            LOWER(email) LIKE '%police%' OR LOWER(email) LIKE '%cyber%' OR LOWER(email) LIKE '%crime%'
            OR LOWER(email) LIKE '%cbi%' OR LOWER(email) LIKE '%cid%' OR LOWER(email) LIKE '%hacker%'
            OR LOWER(email) LIKE '%tempmail%'
            OR LOWER(name) LIKE '%police%' OR LOWER(name) LIKE '%cyber crime%'
          )
        LIMIT 10
      `)) as any[];

      for (const u of suspiciousUsers) {
        console.warn(`[SENTINEL-AI] 🚨 Autonomous Quarantine: Suspicious user detected ID=${u.id} (${u.name} / ${u.email}). Auto-suspending account.`);

        // Auto-suspend malicious / suspicious user
        await execute(
          `UPDATE users SET account_status = 'SUSPENDED' WHERE id = ?`,
          [u.id]
        );

        // Record threat in log
        await this.recordThreat({
          ipAddress: '127.0.0.1',
          userId: u.id,
          userIdentifier: `${u.name} (${u.email || u.mobile})`,
          threatType: 'SUSPICIOUS_KEYWORD',
          severity: 'HIGH',
          endpoint: '/autonomous/watchdog-scan',
          method: 'SCAN',
          offendingPayload: `Flagged Name/Email: ${u.name} / ${u.email}`,
          userAgent: 'SYSTEM_SENTINEL_DAEMON',
          actionTaken: 'USER_SUSPENDED',
        });
      }

      // 2. Clean up request rate tracker to avoid memory bloat
      const now = Date.now();
      for (const [key, record] of this.requestRateTracker.entries()) {
        if (now - record.windowStart > 3000) {
          this.requestRateTracker.delete(key);
        }
      }
    } catch (err) {
      // Suppress transient query errors in watchdog
    }
  }

  /**
   * Real-time WAF Inspection: Scans request for attack signatures, bots, and rapid hammering
   */
  static async inspectRequest(req: Request): Promise<{
    blocked: boolean;
    reason?: string;
    threatType?: string;
    incidentId?: string;
    statusCode?: number;
  }> {
    if (!this.isEnabled) {
      return { blocked: false };
    }
    if (!this.isInitialized) {
      await this.initialize();
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const isLoopback = ip === '127.0.0.1' || ip === '::1' || ip.includes('127.0.0.1') || ip === 'localhost';
    const userAgent = req.headers['user-agent'] || '';
    const path = req.path || req.originalUrl || '';
    const method = req.method;

    // 1. Immediate IP Blacklist Check (Zero Latency Memory Cache)
    if (!isLoopback && this.blockedIpsCache.has(ip)) {
      return {
        blocked: true,
        reason: 'Your IP address has been blacklisted by CreativeAi Cyber Sentinel AI due to detected threat activity.',
        threatType: 'IP_BLACKLISTED',
        statusCode: 403,
      };
    }

    // 2. Bot Scanner / Automated Tool Check
    for (const pat of SUSPICIOUS_BOT_AGENTS) {
      if (pat.test(userAgent)) {
        await this.blockIp(ip, `Automated scanner detected: ${userAgent}`);
        const incidentId = await this.recordThreat({
          ipAddress: ip,
          userId: (req as any).user?.userId || null,
          userIdentifier: (req as any).user?.mobile || null,
          threatType: 'BOT_SCANNER',
          severity: 'CRITICAL',
          endpoint: path,
          method,
          offendingPayload: `User-Agent: ${userAgent}`,
          userAgent,
          actionTaken: 'BLOCKED_IP',
        });
        return {
          blocked: true,
          reason: 'Access Blocked: Malicious automated security scanner signature detected.',
          threatType: 'BOT_SCANNER',
          incidentId,
          statusCode: 403,
        };
      }
    }

    // 3. Rapid Clicking / Macro Hammering Protection (Burst throttle)
    const sensitiveEndpoints = ['/orders', '/withdrawal', '/deposits', '/rewards/play', '/auth/login', '/auth/register'];
    const isSensitive = sensitiveEndpoints.some((ep) => path.includes(ep));

    if (isSensitive) {
      const now = Date.now();
      const trackerKey = `${ip}:${path}`;
      const record = this.requestRateTracker.get(trackerKey) || { count: 0, windowStart: now };

      if (now - record.windowStart < 1000) {
        record.count++;
      } else {
        record.count = 1;
        record.windowStart = now;
      }
      this.requestRateTracker.set(trackerKey, record);

      // If user/bot clicks > 8 times per second on sensitive financial endpoints
      if (record.count > 8) {
        const incidentId = await this.recordThreat({
          ipAddress: ip,
          userId: (req as any).user?.userId || null,
          userIdentifier: (req as any).user?.mobile || null,
          threatType: 'RAPID_CLICKING',
          severity: 'HIGH',
          endpoint: path,
          method,
          offendingPayload: `Burst request frequency: ${record.count} reqs/sec on ${path}`,
          userAgent,
          actionTaken: 'FLAGGED',
        });

        return {
          blocked: true,
          reason: 'Rapid clicking / automated macro script detected. Request throttled by Cyber Sentinel AI.',
          threatType: 'RAPID_CLICKING',
          incidentId,
          statusCode: 429,
        };
      }
    }

    // 4. Deep Inspection of Request Body & Query Params
    const bodyStr = req.body ? JSON.stringify(req.body) : '';
    const queryStr = req.query ? JSON.stringify(req.query) : '';
    const combinedPayload = `${path} ${queryStr} ${bodyStr}`;

    // A. SQL Injection Scan
    for (const pat of SQLI_PATTERNS) {
      if (pat.test(combinedPayload)) {
        console.warn(`[SENTINEL-AI] 🚨 SQL Injection signature detected from IP=${ip}:`, combinedPayload.slice(0, 150));
        await this.blockIp(ip, 'SQL Injection payload intercepted');

        const userId = (req as any).user?.userId || null;
        if (userId) {
          await execute(`UPDATE users SET account_status = 'SUSPENDED' WHERE id = ?`, [userId]);
        }

        const incidentId = await this.recordThreat({
          ipAddress: ip,
          userId,
          userIdentifier: (req as any).user?.mobile || null,
          threatType: 'SQL_INJECTION',
          severity: 'CRITICAL',
          endpoint: path,
          method,
          offendingPayload: combinedPayload.slice(0, 500),
          userAgent,
          actionTaken: userId ? 'USER_SUSPENDED' : 'BLOCKED_IP',
        });

        return {
          blocked: true,
          reason: 'Threat Intercepted: Malicious SQL Injection payload detected and blocked by Cyber Sentinel AI.',
          threatType: 'SQL_INJECTION',
          incidentId,
          statusCode: 403,
        };
      }
    }

    // B. XSS Attack Scan
    for (const pat of XSS_PATTERNS) {
      if (pat.test(combinedPayload)) {
        const incidentId = await this.recordThreat({
          ipAddress: ip,
          userId: (req as any).user?.userId || null,
          userIdentifier: (req as any).user?.mobile || null,
          threatType: 'XSS_ATTACK',
          severity: 'HIGH',
          endpoint: path,
          method,
          offendingPayload: combinedPayload.slice(0, 500),
          userAgent,
          actionTaken: 'FLAGGED',
        });

        return {
          blocked: true,
          reason: 'Cross-Site Scripting (XSS) payload detected and blocked by Cyber Sentinel AI.',
          threatType: 'XSS_ATTACK',
          incidentId,
          statusCode: 403,
        };
      }
    }

    // C. Path Traversal & Command Injection Scan
    for (const pat of [...PATH_TRAVERSAL_PATTERNS, ...COMMAND_INJECTION_PATTERNS]) {
      if (pat.test(combinedPayload)) {
        await this.blockIp(ip, 'Path traversal / command injection detected');
        const incidentId = await this.recordThreat({
          ipAddress: ip,
          userId: (req as any).user?.userId || null,
          userIdentifier: (req as any).user?.mobile || null,
          threatType: 'COMMAND_OR_PATH_INJECTION',
          severity: 'CRITICAL',
          endpoint: path,
          method,
          offendingPayload: combinedPayload.slice(0, 500),
          userAgent,
          actionTaken: 'BLOCKED_IP',
        });

        return {
          blocked: true,
          reason: 'Unauthorized System Traversal payload intercepted by Cyber Sentinel AI.',
          threatType: 'SYSTEM_ATTACK',
          incidentId,
          statusCode: 403,
        };
      }
    }

    // D. Suspicious Keywords (e.g. Police, Cyber, Malicious Actors) in Registration / Input
    if (path.includes('/auth/register') || path.includes('/user/profile')) {
      const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
      const isAllowedTestingDomain = email.endsWith('@yopmail.com') || email.endsWith('@example.com') || email.includes('@yopmail.') || email.includes('@example.');

      for (const pat of SUSPICIOUS_KEYWORDS) {
        if (pat.test(bodyStr)) {
          // If the match was in an explicitly permitted testing domain (@yopmail.com / @example.com), permit if name is not an investigative keyword
          if (isAllowedTestingDomain) {
            const name = typeof req.body?.name === 'string' ? req.body.name : '';
            if (!/\b(police|cyber|cbi|cid|crime|cop|hacker)\b/i.test(name)) {
              continue;
            }
          }

          const incidentId = await this.recordThreat({
            ipAddress: ip,
            userId: (req as any).user?.userId || null,
            userIdentifier: (req.body?.email || req.body?.name || req.body?.mobile || 'Unregistered'),
            threatType: 'SUSPICIOUS_KEYWORD',
            severity: 'HIGH',
            endpoint: path,
            method,
            offendingPayload: `Payload contains flagged investigative keyword: ${bodyStr.slice(0, 200)}`,
            userAgent,
            actionTaken: 'FLAGGED',
          });

          return {
            blocked: true,
            reason: 'Security Notice: Registration flagged due to restricted investigative keywords.',
            threatType: 'SUSPICIOUS_KEYWORD',
            incidentId,
            statusCode: 400,
          };
        }
      }
    }

    return { blocked: false };
  }

  /**
   * Record security incident into database
   */
  static async recordThreat(data: {
    ipAddress: string;
    userId: number | null;
    userIdentifier: string | null;
    threatType: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    endpoint: string;
    method: string;
    offendingPayload: string | null;
    userAgent: string | null;
    actionTaken: 'FLAGGED' | 'BLOCKED_IP' | 'USER_SUSPENDED' | 'USER_TERMINATED';
  }): Promise<string> {
    const incidentUuid = randomUUID();
    try {
      await execute(
        `INSERT INTO security_threat_logs (
          uuid, ip_address, user_id, user_identifier, threat_type, severity,
          endpoint, method, offending_payload, user_agent, action_taken
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          incidentUuid,
          data.ipAddress,
          data.userId,
          data.userIdentifier,
          data.threatType,
          data.severity,
          data.endpoint,
          data.method,
          data.offendingPayload,
          data.userAgent,
          data.actionTaken,
        ]
      );
    } catch (err) {
      console.error('[SENTINEL-AI] Failed to record threat log:', err);
    }
    return incidentUuid;
  }

  /**
   * Block IP in memory and database
   */
  static async blockIp(ip: string, reason: string): Promise<void> {
    if (ip === '127.0.0.1' || ip === '::1' || ip.includes('127.0.0.1') || ip === 'localhost') {
      return;
    }
    this.blockedIpsCache.add(ip);
    try {
      await execute(
        `INSERT INTO blocked_ips (ip_address, reason, blocked_by)
         VALUES (?, ?, 'SENTINEL_AI')
         ON DUPLICATE KEY UPDATE threat_count = threat_count + 1, reason = VALUES(reason)`,
        [ip, reason]
      );
      console.log(`[SENTINEL-AI] 🚫 IP ${ip} successfully blacklisted.`);
    } catch (err) {
      console.error('[SENTINEL-AI] Failed to persist blocked IP:', err);
    }
  }

  /**
   * Unblock IP from memory and database
   */
  static async unblockIp(ip: string): Promise<void> {
    this.blockedIpsCache.delete(ip);
    try {
      await execute(`DELETE FROM blocked_ips WHERE ip_address = ?`, [ip]);
      console.log(`[SENTINEL-AI] 🟢 IP ${ip} unblocked.`);
    } catch (err) {
      console.error('[SENTINEL-AI] Failed to unblock IP:', err);
    }
  }

  /**
   * Direct 1-Click Terminate and Delete Suspicious User Account
   */
  static async terminateUser(userId: number, adminId?: number): Promise<{ success: boolean; message: string }> {
    try {
      const user = await queryOne<RowDataPacket>(`SELECT id, name, mobile, email FROM users WHERE id = ?`, [userId]);
      if (!user) {
        throw new Error('User not found');
      }

      // Check last known threat log for user's IP
      const lastThreat = await queryOne<RowDataPacket>(
        `SELECT ip_address FROM security_threat_logs WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
        [userId]
      );

      if (lastThreat && lastThreat.ip_address && lastThreat.ip_address !== '127.0.0.1') {
        await this.blockIp(lastThreat.ip_address, `User terminated by admin: ID ${userId}`);
      }

      // Purge user balances and related records (Cascades handle bank accounts, orders, ledger)
      await execute(`DELETE FROM users WHERE id = ?`, [userId]);

      // Record termination in threat logs
      await this.recordThreat({
        ipAddress: lastThreat?.ip_address || 'ADMIN_ACTION',
        userId: null,
        userIdentifier: `TERMINATED: ${user.name} (${user.mobile})`,
        threatType: 'ACCOUNT_TERMINATION',
        severity: 'CRITICAL',
        endpoint: `/admin/sentinel/user/${userId}/terminate`,
        method: 'POST',
        offendingPayload: `User account deleted permanently by Admin ID ${adminId || 'SUPERADMIN'}`,
        userAgent: 'ADMIN_CONSOLE',
        actionTaken: 'USER_TERMINATED',
      });

      console.log(`[SENTINEL-AI] 🛑 Malicious User ID ${userId} (${user.name}) PERMANENTLY TERMINATED & DELETED.`);
      return { success: true, message: `User ${user.name} (${user.mobile}) terminated and deleted successfully.` };
    } catch (err: any) {
      throw new Error(`Failed to terminate user: ${err.message}`);
    }
  }

  /**
   * Freeze / Suspend Suspicious User Account
   */
  static async freezeUser(userId: number): Promise<{ success: boolean; message: string }> {
    await execute(`UPDATE users SET account_status = 'SUSPENDED' WHERE id = ?`, [userId]);
    return { success: true, message: `User ID ${userId} has been suspended & frozen.` };
  }

  /**
   * Admin: Get Real-time Threat Statistics
   */
  static async getThreatStats(): Promise<any> {
    const [totalThreatsRow] = (await query<RowDataPacket>(`SELECT COUNT(*) as count FROM security_threat_logs`)) as any[];
    const [criticalThreatsRow] = (await query<RowDataPacket>(`SELECT COUNT(*) as count FROM security_threat_logs WHERE severity = 'CRITICAL'`)) as any[];
    const [blockedIpsRow] = (await query<RowDataPacket>(`SELECT COUNT(*) as count FROM blocked_ips`)) as any[];
    const [suspendedUsersRow] = (await query<RowDataPacket>(`SELECT COUNT(*) as count FROM users WHERE account_status = 'SUSPENDED'`)) as any[];

    // Threats by type
    const threatsByType = (await query<RowDataPacket>(`
      SELECT threat_type, COUNT(*) as count
      FROM security_threat_logs
      GROUP BY threat_type
      ORDER BY count DESC
      LIMIT 6
    `)) as any[];

    return {
      isEnabled: this.isEnabled,
      status: this.isEnabled ? 'ACTIVE_GUARDING' : 'OFFLINE',
      totalThreats: totalThreatsRow?.count || 0,
      criticalThreats: criticalThreatsRow?.count || 0,
      blockedIpsCount: blockedIpsRow?.count || this.blockedIpsCache.size,
      suspendedUsersCount: suspendedUsersRow?.count || 0,
      threatsByType,
      activeBlacklist: Array.from(this.blockedIpsCache),
    };
  }

  /**
   * Admin: Get Threat Logs with pagination
   */
  static async getThreatLogs(page = 1, limit = 20): Promise<{ logs: ThreatLog[]; total: number }> {
    const offset = (page - 1) * limit;
    const [countRow] = (await query<RowDataPacket>(`SELECT COUNT(*) as total FROM security_threat_logs`)) as any[];
    const logs = (await query<RowDataPacket>(
      `SELECT * FROM security_threat_logs ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    )) as ThreatLog[];

    return {
      logs,
      total: countRow?.total || 0,
    };
  }

  /**
   * Admin: Resolve a logged threat
   */
  static async resolveThreat(threatId: number): Promise<void> {
    await execute(`UPDATE security_threat_logs SET is_resolved = TRUE WHERE id = ?`, [threatId]);
  }
}
