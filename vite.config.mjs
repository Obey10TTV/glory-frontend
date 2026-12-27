import { defineConfig } from 'vite'
import { readdir, readFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import staticSite from './scripts/staticSite.mjs'

const browserTargets = ['chrome90', 'edge90', 'firefox90', 'safari15', 'ios15']

export default defineConfig({
  build: { target: browserTargets, cssTarget: browserTargets },
  plugins: [react(), staticSite(), {
    name: 'glory-check-compiled-css',
    apply: 'build',
    async writeBundle({ dir }) {
      const files = (await readdir(dir, { recursive: true })).filter(file => file.endsWith('.css'))
      if (!files.length) throw new Error('No production stylesheets to check')
      for (const file of files) {
        const css = await readFile(dir + '/' + file, 'utf8')
        const range = css.match(/@media[^{}]*[<>][^{}]*/)
        if (range) throw new Error(file + ': use min-width or max-width instead of ' + range[0])
      }
      console.log('Checked ' + files.length + ' compiled stylesheets for media query ranges')
    }
  }],
  server: {
    host: '0.0.0.0',
    port: 3000
  },
  preview: {
    host: '0.0.0.0',
    port: 4173
  }
})
