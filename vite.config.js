import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './' : le build fonctionne à n'importe quelle adresse, y compris https://pseudo.github.io/depot/.
// Tailwind CSS est installé : utilise ses classes, du CSS classique, ou les deux.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
});
