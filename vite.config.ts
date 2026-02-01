import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Core vendors
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/@supabase')) {
            return 'supabase';
          }
          if (id.includes('node_modules/jspdf')) {
            return 'pdf';
          }
          if (id.includes('node_modules/react-quill')) {
            return 'editor';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          if (id.includes('node_modules/qrcode') || id.includes('node_modules/dompurify') || id.includes('node_modules/bcryptjs')) {
            return 'utils';
          }

          // Application modules by feature
          if (id.includes('/components/accounting/')) {
            return 'accounting';
          }
          if (id.includes('/components/hr/')) {
            return 'hr';
          }
          if (id.includes('/components/crm/')) {
            return 'crm';
          }
          if (id.includes('/components/platform/')) {
            return 'platform';
          }
          if (id.includes('/components/invoices/') || id.includes('/components/quotes/') || id.includes('/components/orders/')) {
            return 'invoicing';
          }
          if (id.includes('/components/products/') || id.includes('/components/stock/') || id.includes('/components/suppliers/')) {
            return 'inventory';
          }
          if (id.includes('/components/workspace/') || id.includes('/components/projects/')) {
            return 'workspace';
          }
          if (id.includes('/components/network/') || id.includes('/components/partnerships/')) {
            return 'network';
          }
          if (id.includes('/components/legal/') || id.includes('/components/resources/')) {
            return 'legal-resources';
          }

          // Separate pages
          if (id.includes('/pages/Landing.tsx') || id.includes('/components/landing/')) {
            return 'landing';
          }
          if (id.includes('/pages/Dashboard') || id.includes('/pages/DashboardApp')) {
            return 'dashboard';
          }
          if (id.includes('/pages/Workspace.tsx')) {
            return 'workspace-page';
          }
          if (id.includes('/pages/PlatformAdmin.tsx')) {
            return 'platform-page';
          }
          if (id.includes('/pages/CRM.tsx')) {
            return 'crm-page';
          }

          // Common components
          if (id.includes('/components/common/') || id.includes('/components/settings/')) {
            return 'common';
          }
          if (id.includes('/components/notifications/') || id.includes('/components/security/')) {
            return 'core';
          }
        }
      }
    },
    chunkSizeWarningLimit: 600
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    headers: {
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; media-src 'self' blob: data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://flagcdn.com https://api.lengopay.com https://ipapi.co https://api.ipify.org https://openrouter.ai https://api.openrouter.ai https://cloudflareinsights.com https://api.z.ai https://challenges.cloudflare.com; frame-src 'self' https://*.supabase.co https://challenges.cloudflare.com blob: data:; frame-ancestors 'self'; worker-src 'self' blob:; child-src 'self' blob:; object-src 'none';",
    },
  },
  preview: {
    headers: {
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; media-src 'self' blob: data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://flagcdn.com https://api.lengopay.com https://ipapi.co https://api.ipify.org https://openrouter.ai https://api.openrouter.ai https://cloudflareinsights.com https://api.z.ai https://challenges.cloudflare.com; frame-src 'self' https://*.supabase.co https://challenges.cloudflare.com blob: data:; frame-ancestors 'self'; worker-src 'self' blob:; child-src 'self' blob:; object-src 'none';",
    },
  },
});
