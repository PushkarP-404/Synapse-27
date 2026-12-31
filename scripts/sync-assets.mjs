// Copies the Blender exports into public/ so Next.js serves them.
// Source of truth for models stays in 3d-source/assets (written by Blender's synapse_export.py).
// Runs automatically before `npm run dev` and `npm run build`.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(web, '3d-source', 'assets');
const pub = join(web, 'public');

const copy = (from, to) => { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to); };

// 1. models
const models = readdirSync(join(assets, 'models')).filter(f => f.endsWith('.glb'));
for (const f of models) copy(join(assets, 'models', f), join(pub, 'models', f));

// 2. layout (route, island positions, sun) exported from Blender
copy(join(assets, 'scene_layout.json'), join(pub, 'scene_layout.json'));

console.log(`sync-assets: ${models.length} models + scene_layout.json -> public/`);
