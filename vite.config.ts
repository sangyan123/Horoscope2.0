import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, (process as any).cwd(), '');

  // .env.local is loaded in every mode, so a leftover MOCK=1 would otherwise
  // ship mock data to production. Hard-gate it to non-production builds.
  const mockEnabled = mode !== 'production' && env.MOCK === '1';

  return {
    plugins: [react()],
    define: {
      // This ensures process.env.API_KEY works in the frontend code.
      // Both fall back to '' — JSON.stringify(undefined) yields undefined,
      // and Vite rejects a non-string define value, breaking the build.
      'process.env.API_KEY': JSON.stringify(env.API_KEY ?? ''),
      'process.env.MOCK': JSON.stringify(mockEnabled ? '1' : '')
    },
    server: {
      // bind 0.0.0.0 to bypass FlClash hijacking 127.0.0.1 loopback ports
      host: '0.0.0.0',
      port: 3000
    }
  };
});