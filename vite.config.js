import { defineConfig } from 'vite';

const base = process.env.GITHUB_PAGES === 'true' ? '/nico-shoot/' : '/';

export default defineConfig({ base });
