import { copyFile, mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Always allocate a new vault: never accept a personal vault path.
const root = fileURLToPath(new URL('../../', import.meta.url));
export async function prepareVault(theme = 'dark') {
  const parent = await mkdtemp(join(tmpdir(), 'transcript-screenshots-'));
  try {
    const vault = join(parent, 'Demo');
    const config = join(vault, '.obsidian');
    const plugin = join(config, 'plugins/transcript-studio');
    await mkdir(plugin, { recursive: true });
    for (const file of ['main.js', 'styles.css', 'manifest.json']) {
      await copyFile(join(root, file), join(plugin, file));
    }
    const source = await readFile(new URL('./demo/Studio.md', import.meta.url), 'utf8');
    await writeFile(join(vault, 'Studio.md'), source);
    await copyFile(new URL('./demo/Meaning.md', import.meta.url), join(vault, 'Meaning.md'));
    await writeFile(
      join(vault, 'Reading.md'),
      source.replace('video: demo.wav\n', '').replace('![[demo.wav]]\n', ''),
    );
    await writeFile(join(config, 'community-plugins.json'), JSON.stringify(['transcript-studio']));
    await writeFile(
      join(config, 'appearance.json'),
      JSON.stringify({
        baseFontSize: 16,
        theme: theme === 'dark' ? 'obsidian' : 'moonstone',
        cssTheme: '',
      }),
    );
    // Original synthetic audio, generated offline; 48 seconds, mono PCM, 8 kHz.
    const samples = 48 * 8000;
    const wav = Buffer.alloc(44 + samples * 2);
    wav.write('RIFF');
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(16000, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(samples * 2, 40);
    for (let i = 0; i < samples; i++) {
      wav.writeInt16LE(Math.round(1000 * Math.sin((2 * Math.PI * 220 * i) / 8000)), 44 + i * 2);
    }
    await writeFile(join(vault, 'demo.wav'), wav);
    await writeFile(
      join(plugin, 'data.json'),
      JSON.stringify({
        interfaceLanguage: 'en',
        displaySettings: { showTimestamps: true, speakers: true, annotationMode: 'expanded' },
      }),
    );
    await writeFile(
      join(config, 'app.json'),
      JSON.stringify({ trustCommunityPlugins: true, alwaysUpdateLinks: false }),
    );
    await writeFile(
      join(config, 'core-plugins.json'),
      JSON.stringify(['file-explorer', 'switcher', 'command-palette']),
    );
    return vault;
  } catch (error) {
    await rm(parent, { recursive: true, force: true });
    throw error;
  }
}
