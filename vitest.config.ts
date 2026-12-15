import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      name: 'obsidian-host-boundary',
      enforce: 'pre',
      // Obsidian supplies this module at runtime; host tests provide their own vi.mock factory.
      resolveId(id) {
        if (id === 'obsidian') return id;
      },
      load(id) {
        if (id === 'obsidian') return 'export {};';
      },
    },
  ],
});
