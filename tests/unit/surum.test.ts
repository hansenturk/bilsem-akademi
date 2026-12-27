import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import eski from './eski-sorular.json';
import { TEMPLATES, fromId } from '../../src/engine/index.ts';
import { OBJECTS } from '../../src/engine/objects.ts';
import * as simgeler from '../../src/components/iconset.ts';

describe('içerik sürümü', () => {
  it('havuzlar genişlese de daha önce kaydedilmiş soru kimlikleri aynı soruyu üretir', () => {
    for (const [id, iz] of Object.entries(eski)) {
      const h = createHash('sha1'); const t = TEMPLATES.find((x) => x.id === id)!;
      for (const g of t.grades) for (const l of [1, 4, 6, 9]) for (const s of ['m1x', 'banka-4', 'std1-3']) { const { prompt, scene, stimulus, play, answer } = fromId(`${id}~${g}~${l}~${s}`); h.update(JSON.stringify([prompt, scene, stimulus, play, answer])); }
      expect(h.digest('hex').slice(0, 10), id).toBe(iz);
    }
  });
  it('bütün nesnelerin simgesi paketlenmiştir', () => { for (const [k, o] of Object.entries(OBJECTS)) expect(simgeler, k).toHaveProperty(o.l); });
});
