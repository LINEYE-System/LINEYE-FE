import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { practiceServer } from './mock/server.js'

const DEFAULT_API = 'http://localhost:8080'

// 개발 서버가 /api 요청을 백엔드(LINEYE-BE)로 넘긴다. 화면과 API가 같은 주소가 되어 CORS 설정 없이 쿠키까지 오간다
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), 'API_').API_TARGET || DEFAULT_API
  const proxy = { '/api': { target, changeOrigin: true } }

  return {
    plugins: [vue(), mode === 'mock' && practiceServer(target)], // npm run dev:mock
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { proxy },
    preview: { proxy },
    build: {
      // 한글 글꼴은 글자 범위마다 나뉜 파일이라 쓰는 것만 받는다. CSS에 끼워 넣으면 전부 받게 된다
      assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
      // 체결 라인의 three.js는 넓은 화면의 대시보드에서만 따로 받는다
      chunkSizeWarningLimit: 650
    },
    test: { include: ['src/**/*.test.js'] }
  }
})
