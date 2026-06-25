import { cp, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const path of ['index.html', 'src', 'docs', 'README.md']) {
  if (existsSync(path)) await cp(path, `dist/${path}`, { recursive: true });
}
console.log('Built static app to dist/');
