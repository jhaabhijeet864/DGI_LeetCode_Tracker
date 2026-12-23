import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import leetcodeHandler from './api/leetcode.js';
import githubHandler from './api/github.js';

function createDevApiMiddleware() {
  return {
    name: 'api-serverless-dev-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/leetcode') && !req.url?.startsWith('/api/github')) {
          return next();
        }
        try {
          const urlObj = new URL(req.url, 'http://localhost:3000');
          const fakeReq = {
            method: req.method,
            query: Object.fromEntries(urlObj.searchParams.entries())
          };
          const fakeRes = {
            setHeader: (k, v) => res.setHeader(k, v),
            status: (code) => ({
              json: (data) => {
                res.statusCode = code;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
              }
            })
          };
          if (req.url.startsWith('/api/leetcode')) {
            return await leetcodeHandler(fakeReq, fakeRes);
          }
          return await githubHandler(fakeReq, fakeRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Local API middleware error' }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), createDevApiMiddleware()],
  server: {
    port: 3000,
    open: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-icons': ['lucide-react']
        }
      }
    }
  }
});
