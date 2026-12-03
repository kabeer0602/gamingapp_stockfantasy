import { Request, Response, NextFunction } from 'express';
import { CyberSentinelService } from '../services/cyber-sentinel.service.js';

export async function sentinelWafMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const inspection = await CyberSentinelService.inspectRequest(req);

    const isArmed = CyberSentinelService.getIsEnabled();
    res.setHeader('X-Sentinel-Shield', isArmed ? 'ARMED' : 'STANDBY');

    if (inspection.blocked) {
      const statusCode = inspection.statusCode || 403;
      return res.status(statusCode).json({
        success: false,
        error: 'SENTINEL_SECURITY_TERMINATION',
        threatType: inspection.threatType || 'MALICIOUS_ACTIVITY',
        message: inspection.reason || 'Access Terminated by CreativeAi Cyber Sentinel AI.',
        incidentId: inspection.incidentId || undefined,
        timestamp: new Date().toISOString(),
      });
    }

    next();
  } catch (err) {
    // Fail-safe: log and continue to avoid bringing down service on edge parsing error
    console.error('[SENTINEL-WAF] Error inspecting request:', err);
    next();
  }
}
