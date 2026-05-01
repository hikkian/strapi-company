import type { StrapiApp } from '@strapi/strapi/admin';

export default {
  config: {
    locales: ['ru'],
  },
  bootstrap(app: StrapiApp) {
    if (typeof window === 'undefined') return;

    const STYLE_ID = 'company-role-hide';

    // Fetch current user role from Strapi — works after login (session cookie / token)
    const applyRoleBasedUI = async () => {
      if (document.getElementById(STYLE_ID)) return;

      try {
        // Get token from localStorage — Strapi 5 admin stores it under various keys
        let token = '';
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i) ?? '';
          const val = localStorage.getItem(key) ?? '';
          // Strapi stores JWT in keys containing 'token' or 'jwtToken'
          if ((key.toLowerCase().includes('token') || key.toLowerCase().includes('jwt')) && val.length > 50 && !val.startsWith('{')) {
            token = val;
            break;
          }
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/admin/users/me', { credentials: 'include', headers });
        if (!res.ok) return; // not logged in yet — observer will retry on DOM change

        const data = await res.json();
        const roles: Array<{ name: string }> = data?.data?.roles ?? [];
        const isSuperAdmin = roles.some((r) => r.name === 'Super Admin');

        if (isSuperAdmin) return; // Super Admin sees everything

        // Hide Deploy and Settings nav items for Content Manager
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
          /* Hide Deploy (Strapi Cloud) */
          a[href="/admin/plugins/cloud"] { display: none !important; }

          /* Hide Settings gear icon in sidebar */
          a[href="/admin/settings"] { display: none !important; }
        `;
        document.head.appendChild(style);
      } catch (_) {}
    };

    // Run immediately
    applyRoleBasedUI();

    // Also re-run whenever DOM changes (catches post-login render)
    const observer = new MutationObserver(() => {
      if (!document.getElementById(STYLE_ID)) {
        applyRoleBasedUI();
      }
    });

    const startObserver = () => {
      observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.body) {
      startObserver();
    } else {
      document.addEventListener('DOMContentLoaded', startObserver);
    }
  },
};
