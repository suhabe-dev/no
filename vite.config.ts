import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 部署沙箱会注入 PORT 环境变量；本地开发不设 PORT 时回退到 5173
const port = Number(process.env.PORT) || 5173;

// Supabase 公开配置：publishable key 本身设计用于浏览器，可安全公开。
// 注入到构建中，确保部署沙箱未上传 .env 时线上也能读到配置。
const supabaseUrl = 'https://rrmtfpmartoebwifxvgb.supabase.co';
const supabaseAnonKey = 'sb_publishable_I4rIVB40eOfVefgO7RwC7g_9jE076Ad';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  // 允许部署沙箱的反向代理域名访问，否则 Vite 会报 "Blocked request. This host is not allowed."
  server: {
    host: '0.0.0.0',
    port,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port,
    allowedHosts: true,
  },
});
