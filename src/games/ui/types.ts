/** Oyunlar tamamlandığında 1-3 yıldız bildirir; oyunlarda kaybetmek yoktur. */
export interface GameProps { d: number; seed: string; onDone: (stars: number, note: string) => void }
export const starsBy = (v: number, three: number, two: number) => (v <= three ? 3 : v <= two ? 2 : 1);
