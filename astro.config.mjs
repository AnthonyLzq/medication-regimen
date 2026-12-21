import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://medication-regimen.vercel.app',
  integrations: [react(), sitemap()],
});
