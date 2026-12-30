import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'

// https://vitejs.dev/config/
export default defineConfig({
  // 相对路径，静态托管在任意子路径下都能加载资源
  base: './',
  envDir: 'config',
  plugins: [react(), svgr()]
})
