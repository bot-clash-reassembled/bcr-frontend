import fs from 'fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  if (command === 'serve') {
    return {
      plugins: [react()],
      server: {
        allowedHosts: ['dev.bcr.local'],
        host: '0.0.0.0',
        port: 3000,
        https: {
          key: fs.readFileSync('./vite-tls/dev.bcr.local-key.pem'),
          cert: fs.readFileSync('./vite-tls/dev.bcr.local.pem'),
        },
        proxy: { '/api': 'http://localhost:8000' }
      }
    }
  } else {
    return {
      plugins: [react()]
    }
  }
});
