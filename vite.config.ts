import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CDN_EXTERNALS: Record<string, string> = {
  'firebase/app': 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js',
  'firebase/auth': 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js',
  'firebase/firestore': 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js',
  docx: 'https://esm.sh/docx@9.16.1',
  'docx/math': 'https://esm.sh/docx@9.16.1/math',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/+esm',
  'html2canvas-pro': 'https://cdn.jsdelivr.net/npm/html2canvas-pro@2.6.5/+esm',
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm',
};

function externalCdnImports(): Plugin {
  return {
    name: 'external-cdn-imports',
    enforce: 'pre',
    resolveId(source) {
      const target = CDN_EXTERNALS[source];
      if (target) {
        return { id: target, external: true };
      }
      return null;
    },
  };
}

export default defineConfig(() => {
  const disableHmr = process.env.DISABLE_HMR === 'true';
  return {
    plugins: [externalCdnImports(), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-dev-runtime',
        'lucide-react',
        'katex',
        'canvas-confetti',
        'jszip',
        'mathml2omml',
        'temml',
      ],
    },
    build: {
      sourcemap: false,
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      strictPort: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: !disableHmr,
      ws: disableHmr ? (false as const) : undefined,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: disableHmr ? null : {},
    },
  };
});
