import * as esbuild from 'esbuild';
const production = process.argv.includes('production');
const context = await esbuild.context({
  entryPoints: ['src/main.ts'],
  define: {
    __YOUTUBE_PLAYER_URL__: JSON.stringify(
      process.env.YOUTUBE_PLAYER_URL ??
        'https://nromik.github.io/obsidian-transcript-studio/player/v1/',
    ),
    __FEEDBACK_REPOSITORY__: JSON.stringify(
      process.env.FEEDBACK_REPOSITORY ?? 'https://github.com/nromik/obsidian-transcript-studio',
    ),
  },
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  outfile: 'main.js',
  external: ['obsidian', 'electron', '@codemirror/*', '@lezer/*'],
  sourcemap: production ? false : 'inline',
  minify: production,
  logLevel: 'info',
});
if (production) {
  try {
    await context.rebuild();
  } finally {
    await context.dispose();
  }
} else {
  await context.watch();
}
