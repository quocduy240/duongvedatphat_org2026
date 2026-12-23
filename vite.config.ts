import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Strip internal AI Studio planning/history files from production Static Assets
          const distAiStudio = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAiStudio)) {
            for (const entry of fs.readdirSync(distAiStudio)) {
              if (/\.(md|json)$/i.test(entry)) {
                fs.rmSync(path.join(distAiStudio, entry), {force: true});
              }
            }
          }
        },
      },
      {
        name: 'dev-public-media-rewrite',
        configureServer(server): void {
          server.middlewares.use((req, _res, next) => {
            const url = req.url ?? '';
            if (url.startsWith('/api/v1/public/media/images/')) {
              const filename = url.slice('/api/v1/public/media/images/'.length).split('?')[0];
              if (/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) {
                req.url = `/src/assets/images/${filename}`;
              }
            } else if (
              url.startsWith('/api/v1/public/media/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf')
            ) {
              req.url = '/assets/aistudio/Hanh_Huong_An_Do_Nepal_12N_Infographic_fd16399f.pdf';
            }
            next();
          });
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
