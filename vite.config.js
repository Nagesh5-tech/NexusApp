import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/NexusApp/' : '/',
  plugins: [react()],
  server: {
    port: 5174,
    open: false,
    host: true,
    proxy: {
      '/admin': {
        target: 'http://localhost:9090',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            const sc = proxyRes.headers['set-cookie']
            if (sc) {
              proxyRes.headers['set-cookie'] = sc.map(cookieStr => 
                cookieStr
                  .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
                  .replace(/;\s*Domain=localhost/gi, '')
              )
            }
          })
        }
      },
      '/api': {
        target: 'http://localhost:9090',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            const sc = proxyRes.headers['set-cookie']
            if (sc) {
              proxyRes.headers['set-cookie'] = sc.map(cookieStr => 
                cookieStr
                  .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
                  .replace(/;\s*Domain=localhost/gi, '')
              )
            }
          })
        }
      }
    }
  }
}))
