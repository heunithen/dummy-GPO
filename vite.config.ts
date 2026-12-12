import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// GitHub Pages project site: https://heunithen.github.io/dummy-GPO/
export default defineConfig({
  base: '/dummy-GPO/',
  plugins: [svelte()],
  assetsInclude: ['**/*.WEBP', '**/*.webp'],
})
