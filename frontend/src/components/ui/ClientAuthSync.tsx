'use client';

import { useEffect } from 'react';

/**
 * ClientAuthSync: Global Client-side Authentication & Fetch Interceptor
 *
 * Automatically injects the JWT Bearer token from localStorage and credentials: 'include'
 * to every client-side fetch call directed at '/api/*'.
 *
 * This provides rock-solid dual-layer authentication:
 * 1. Works seamlessly even when mobile browsers (Safari / Chrome Android) block or drop
 *    cookies over raw IP / HTTP local development URLs (e.g. 192.168.1.84:3000).
 * 2. Works alongside httpOnly cookies when they are available.
 * 3. Eliminates random 401s, page hanging, and redirect loops.
 */
export function ClientAuthSync() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check if already patched to avoid duplicate wrappers
    if ((window as any).__finvest_fetch_patched) return;
    (window as any).__finvest_fetch_patched = true;

    const originalFetch = window.fetch;

    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      let url = '';
      if (typeof input === 'string') {
        url = input;
      } else if (input instanceof URL) {
        url = input.toString();
      } else if (typeof input === 'object' && 'url' in input) {
        url = input.url;
      }

      // Check if this request is targeted at our backend API
      if (url.startsWith('/api/') || url.includes('/api/')) {
        const isAdminRoute = url.includes('/api/admin');
        const token = isAdminRoute
          ? localStorage.getItem('finvest_admin_token')
          : localStorage.getItem('finvest_token');

        const options: RequestInit = { ...(init || {}) };
        const headers = new Headers(
          options.headers || (typeof input === 'object' && 'headers' in input ? input.headers : {})
        );

        // Inject Authorization Bearer token if not explicitly provided
        if (token && !headers.has('Authorization')) {
          headers.set('Authorization', `Bearer ${token}`);
        }

        options.headers = headers;

        // Ensure credentials are sent along with cross-origin or proxied requests
        if (!options.credentials) {
          options.credentials = 'include';
        }

        return originalFetch.call(this, input, options);
      }

      return originalFetch.call(this, input, init);
    };
  }, []);

  return null;
}
