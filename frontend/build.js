const esbuild = require('esbuild');
const path = require('path');

esbuild.build({
  entryPoints: ['src/index.tsx'],
  bundle: true,
  outfile: 'public/bundle.js',
  platform: 'browser',
  target: ['chrome90', 'firefox88', 'safari14'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: false,
  sourcemap: false,
  loader: { '.tsx': 'tsx', '.ts': 'ts' },
}).then(() => console.log('✓ Build complete → public/bundle.js'))
  .catch(() => process.exit(1));
