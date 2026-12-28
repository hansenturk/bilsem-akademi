/** Tekrar üretilebilir rastgelelik: aynı anahtar her zaman aynı soruyu verir. */
export class Rng {
  private s: number;
  /** surum: içerik sürümü. Eski soru kimlikleri kendi sürümüyle aynı soruyu üretmeye devam eder. */
  constructor(seed: string, readonly surum: 1 | 2 | 3 = 1) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    this.s = h >>> 0;
    for (let i = 0; i < 4; i++) this.next();
  }
  /** 2. sürüm: genişletilmiş içerik havuzları */
  get yeni() { return this.surum >= 2; }
  /** 3. sürüm: denetimde bulunan hatalı sorular düzeltildi */
  get duzgun() { return this.surum >= 3; }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** a ve b dahil */
  int(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); }
  bool(p = 0.5) { return this.next() < p; }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]; }
  shuffle<T>(xs: readonly T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = this.int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  sample<T>(xs: readonly T[], n: number): T[] {
    if (n > xs.length) throw new Error(`sample: ${n} > ${xs.length}`);
    return this.shuffle(xs).slice(0, n);
  }
}
