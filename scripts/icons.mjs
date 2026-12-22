// favicon.svg dosyasından PWA simgelerini üretir: NODE_PATH ile kurulu playwright gerekir.
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); const b = await chromium.launch();
for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${readFileSync('public/favicon.svg', 'utf8')}`); await p.screenshot({ path: `public/icon-${s}.png` }); } await b.close();
