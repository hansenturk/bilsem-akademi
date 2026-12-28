/** Kullanım: npm run denetle -- [seviye başına soru] [anahtar] */
import { TEMPLATES } from '../src/engine/index.ts';
import { COZUCU } from './cozucu.ts';
import { tara } from './denetle.ts';
const adet = Number(process.argv[2] ?? 40), anahtar = process.argv[3] ?? `d${Date.now().toString(36)}-`; const bas = Date.now(); const { soru, bulgu } = tara(anahtar, adet);
const g = new Map<string, { n: number; id: string }>(); for (const b of bulgu) { const k = `${b.id.split('~')[0]}: ${b.sorun.replace(/\d+/g, '#').slice(0, 90)}`; const x = g.get(k); if (x) x.n++; else g.set(k, { n: 1, id: `${b.id}  ${b.sorun}` }); }
console.log(`${soru} soru denetlendi (${TEMPLATES.length} tür, ${Object.keys(COZUCU).length} türde bağımsız çözüm, anahtar ${anahtar}, ${((Date.now() - bas) / 1000).toFixed(0)} sn).`);
if (g.size) { console.log(`${bulgu.length} sorun bulundu:`); for (const [k, v] of [...g].sort((a, b) => b[1].n - a[1].n)) console.log(`- ${k} (${v.n} kez)\n    örnek: ${v.id}`); process.exit(1); }
console.log('Hatalı soru bulunmadı.');
