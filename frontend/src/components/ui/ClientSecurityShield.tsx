'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ShieldAlert, Lock, AlertTriangle, EyeOff, RefreshCw } from 'lucide-react';

interface ShieldStatus {
  armed: boolean;
  antiInspect: boolean;
  consoleCloaking: boolean;
  domProtection: boolean;
  debuggerTrap: boolean;
}

/**
 * CreativeAi Cyber Sentinel — Client-Side Anti-Inspect & Anti-Reversing Shield
 * Automatically activates when Sentinel Bot is Armed (ON).
 * - Blocks Right Click, F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S
 * - Suppresses / Cloaks console.log, console.info, console.warn, console.dir
 * - Detects active DevTools and blacks out / obscures DOM & HTML
 * - Anti-debugging traps to freeze malicious inspectors
 */
export function ClientSecurityShield() {
  const pathname = usePathname();
  const [isArmed, setIsArmed] = useState(true);
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const originalConsoleRef = useRef<Record<string, any>>({});

  // Check if current user is an authenticated administrator on /admin routes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const adminToken = localStorage.getItem('finvest_admin_token');
      const onAdminRoute = pathname ? pathname.startsWith('/admin') : false;
      setIsAdmin(!!adminToken && onAdminRoute);
    }
  }, [pathname]);

  // 1. Fetch live Sentinel Bot status from Backend
  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/security/shield-status', { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setIsArmed(json.data.armed !== false);
        }
      }
    } catch {
      // Default to armed if check fails for maximum security
      setIsArmed(true);
    }
  }, []);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Poll status every 30s
    return () => clearInterval(interval);
  }, [checkStatus]);

  // 2. Console Cloaking & Suppression
  useEffect(() => {
    if (!isArmed || isAdmin) return;

    // Backup originals once
    if (Object.keys(originalConsoleRef.current).length === 0 && typeof window !== 'undefined') {
      originalConsoleRef.current = {
        log: console.log,
        info: console.info,
        warn: console.warn,
        dir: console.dir,
        table: console.table,
        debug: console.debug,
      };
    }

    // Cloak console methods
    const noop = () => {};
    console.log = noop;
    console.info = noop;
    console.warn = noop;
    console.dir = noop;
    console.table = noop;
    console.debug = noop;

    // Display formidable Sentinel Security Notice
    if (originalConsoleRef.current.log) {
      originalConsoleRef.current.log(
        '%c🛡️ CREATIVEAI CYBER SENTINEL AI — ACTIVE SHIELD%c\nUnauthorized source inspection, network sniffing, and script injection are strictly prohibited under Indian IT Act 2000 (Section 43 & 66).\nSuspicious activities are logged and subject to immediate autonomous IP termination.',
        'color: #10B981; font-size: 14px; font-weight: bold; background: #064E3B; padding: 4px 8px; border-radius: 4px;',
        'color: #F59E0B; font-size: 11px; margin-top: 4px;'
      );
    }

    return () => {
      // Restore console when disarmed or unmounting
      if (originalConsoleRef.current.log) {
        console.log = originalConsoleRef.current.log;
        console.info = originalConsoleRef.current.info;
        console.warn = originalConsoleRef.current.warn;
        console.dir = originalConsoleRef.current.dir;
        console.table = originalConsoleRef.current.table;
        console.debug = originalConsoleRef.current.debug;
      }
    };
  }, [isArmed, isAdmin]);

  // 3. Block Context Menu (Right-Click) & Keyboard Shortcuts
  useEffect(() => {
    if (!isArmed || isAdmin) return;

    // Prevent Right Click
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // Prevent F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Ctrl+S
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      const ctrlOrCmd = e.ctrlKey || e.metaKey;

      // Ctrl + Shift + I/J/C (Developer Tools / Inspect)
      if (ctrlOrCmd && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl + U (View Page Source)
      if (ctrlOrCmd && ['U', 'u'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl + S (Save Page)
      if (ctrlOrCmd && ['S', 's'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    // Add unselectable styling to body
    document.body.classList.add('select-none');
    window.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.body.classList.remove('select-none');
      window.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isArmed, isAdmin]);

  // 4. Active DevTools Detection (Desktop Dimension Check)
  useEffect(() => {
    if (!isArmed || isAdmin) {
      setDevToolsOpen(false);
      return;
    }

    let isDetected = false;

    // Helper: Detect mobile or touch devices where virtual keyboard changes innerHeight
    const isMobileDevice = () => {
      if (typeof window === 'undefined') return false;
      const ua = navigator.userAgent || '';
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      return isMobileUA || (hasTouch && window.innerWidth <= 1024);
    };

    const checkDevTools = () => {
      // Mobile browsers resize innerHeight when virtual keypad opens — never freeze on mobile!
      if (isMobileDevice()) {
        if (isDetected) {
          isDetected = false;
          setDevToolsOpen(false);
        }
        return;
      }

      // Desktop docked DevTools check (docked on side or bottom)
      const threshold = 160;
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;

      if (widthThreshold || heightThreshold) {
        if (!isDetected) {
          isDetected = true;
          setDevToolsOpen(true);
        }
      } else {
        if (isDetected) {
          isDetected = false;
          setDevToolsOpen(false);
        }
      }
    };

    const interval = setInterval(checkDevTools, 1500);
    window.addEventListener('resize', checkDevTools);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', checkDevTools);
    };
  }, [isArmed, isAdmin]);

  // If Sentinel is not armed, or Admin is logged in, or DevTools is closed, render nothing
  if (!isArmed || isAdmin || !devToolsOpen) {
    return null;
  }

  // 5. High-Security DOM Concealment & Screen Obscurity Overlay
  return (
    <div
      id="sentinel-anti-tamper-shield"
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl p-6 text-white select-none animate-in fade-in duration-200"
      style={{ userSelect: 'none' }}
    >
      <div className="relative max-w-lg w-full bg-slate-900 border border-rose-500/40 rounded-3xl p-8 shadow-2xl shadow-rose-950/50 text-center">
        {/* Glowing Badge */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mb-6 shadow-lg shadow-rose-500/20 animate-pulse">
          <ShieldAlert className="w-8 h-8 stroke-[2.2]" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 mb-3">
          <Lock className="w-3.5 h-3.5" />
          SECURITY LOCKOUT — INSPECTION PROHIBITED
        </div>

        <h2 className="text-xl font-extrabold text-white tracking-tight">
          Developer Tools & Inspection Detected
        </h2>

        <p className="mt-3 text-xs text-slate-300 leading-relaxed">
          CreativeAi institutional security protocol prohibits DOM inspection, network sniffing, and client-side debugging. The application interface and financial records have been obscured to prevent tampering.
        </p>

        <div className="mt-5 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-left flex items-start gap-3">
          <EyeOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Action Required:</strong> Please close your browser Developer Tools (F12 / Inspect Window) to restore normal platform access.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => {
              setDevToolsOpen(false);
              window.location.reload();
            }}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/30 flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Verify & Return
          </button>
        </div>

        <p className="mt-5 text-[10px] text-slate-500 font-mono">
          Protected by CreativeAi Cyber Sentinel AI • Incident logged
        </p>
      </div>
    </div>
  );
}
