import { defineConfig } from 'vite';

// Authenticated preview hostname configured for this Cloud environment.
const previewHost = '5c0f705af1488191b951bea1d79a75f7--3000--preview.chatgpt.site';

export default defineConfig({
  server: { allowedHosts: [previewHost] },
  preview: { allowedHosts: [previewHost] },
});
