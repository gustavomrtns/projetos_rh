import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({base:'./',root:'src/web',publicDir:'../../public',plugins:[react(),tailwindcss()],build:{outDir:'../../../gt360/modules/avaliacoes-comportamentais',emptyOutDir:true,sourcemap:false,assetsInlineLimit:0}});
