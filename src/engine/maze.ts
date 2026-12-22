import type { Cmd, Item, MazeSpec, Scene } from './types.ts';
import { mod, sc, shape, text } from './scene.ts';
import type { Rng } from './rng.ts';

export const DIRS: [number, number][] = [[-1, 0], [0, 1], [1, 0], [0, -1]];
export const CMD_TR: Record<Cmd, string> = { ileri: 'ileri git', sag: 'sağa dön', sol: 'sola dön' };
export interface RunStep { pos: [number, number]; dir: number; bump: boolean }

/** Komutları adım adım çalıştırır; duvara çarpınca durur. */
export function run(m: Pick<MazeSpec, 'rows' | 'cols' | 'walls' | 'start' | 'dir'>, cmds: readonly Cmd[]): RunStep[] {
  let [r, c] = m.start, d = m.dir; const out: RunStep[] = [];
  for (const x of cmds) {
    if (x === 'sag') d = mod(d + 1, 4); else if (x === 'sol') d = mod(d - 1, 4);
    else {
      const nr = r + DIRS[d][0], nc = c + DIRS[d][1];
      if (nr < 0 || nc < 0 || nr >= m.rows || nc >= m.cols || m.walls.includes(`${nr},${nc}`)) { out.push({ pos: [r, c], dir: d, bump: true }); break; }
      r = nr; c = nc;
    }
    out.push({ pos: [r, c], dir: d, bump: false });
  }
  return out;
}
export function reaches(m: MazeSpec, cmds: readonly Cmd[]) {
  const s = run(m, cmds), e = s.at(-1);
  return !!e && !e.bump && s.length === cmds.length && e.pos[0] === m.goal[0] && e.pos[1] === m.goal[1];
}
/** En kısa komut dizisi (genişlik öncelikli arama); yol yoksa null */
export function solveProgram(m: MazeSpec): Cmd[] | null {
  const q: { p: [number, number]; d: number; c: Cmd[] }[] = [{ p: m.start, d: m.dir, c: [] }], seen = new Set([`${m.start},${m.dir}`]);
  while (q.length) {
    const s = q.shift()!; if (s.p[0] === m.goal[0] && s.p[1] === m.goal[1]) return s.c;
    for (const x of ['ileri', 'sag', 'sol'] as Cmd[]) {
      const e = run({ ...m, start: s.p, dir: s.d }, [x])[0]; const k = `${e.pos},${e.dir}`;
      if (!e.bump && !seen.has(k)) { seen.add(k); q.push({ p: e.pos, d: e.dir, c: [...s.c, x] }); }
    }
  }
  return null;
}
export function solvePath(m: MazeSpec): string[] | null {
  const prev = new Map<string, string | null>([[m.start.join(), null]]), q = [m.start];
  while (q.length) {
    const [r, c] = q.shift()!;
    if (r === m.goal[0] && c === m.goal[1]) { const out: string[] = []; let k: string | null = `${r},${c}`; while (k) { out.unshift(k); k = prev.get(k)!; } return out; }
    for (const [dr, dc] of DIRS) { const n: [number, number] = [r + dr, c + dc], k = n.join(); if (n[0] >= 0 && n[1] >= 0 && n[0] < m.rows && n[1] < m.cols && !m.walls.includes(k) && !prev.has(k)) { prev.set(k, `${r},${c}`); q.push(n); } }
  }
  return null;
}
export function validPath(m: MazeSpec, path: readonly string[]) {
  if (path[0] !== m.start.join() || path.at(-1) !== m.goal.join()) return false;
  return path.every((k, i) => { const [r, c] = k.split(',').map(Number); if (r < 0 || c < 0 || r >= m.rows || c >= m.cols || m.walls.includes(k)) return false; if (!i) return true; const [a, b] = path[i - 1].split(',').map(Number); return Math.abs(a - r) + Math.abs(b - c) === 1; });
}
export function randomMaze(r: Rng, rows: number, cols: number, density: number, mode: 'program' | 'path', minLen: number): MazeSpec {
  for (let t = 0; t < 300; t++) {
    const cell = (): [number, number] => [r.int(0, rows - 1), r.int(0, cols - 1)]; const start = cell(), goal = cell(); const walls: string[] = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (`${i},${j}` !== start.join() && `${i},${j}` !== goal.join() && r.bool(density)) walls.push(`${i},${j}`);
    const m: MazeSpec = { rows, cols, walls, start, goal, dir: r.int(0, 3), mode, maxCmds: 0 }; const s = mode === 'program' ? solveProgram(m) : solvePath(m);
    if (s && s.length >= minLen && s.length <= minLen + 4) return { ...m, maxCmds: s.length + 3 };
  }
  throw new Error('labirent üretilemedi');
}
export function mazeScene(m: Pick<MazeSpec, 'rows' | 'cols' | 'walls' | 'start' | 'dir'> & { goal?: [number, number] }, u = 60): Scene {
  const items: Item[] = [];
  for (let i = 0; i < m.rows; i++) for (let j = 0; j < m.cols; j++) items.push({ k: 'rect', x: j * u + 2, y: i * u + 2, w: u - 4, h: u - 4, c: m.walls.includes(`${i},${j}`) ? 'lacivert' : 'beyaz', stroke: 'gri', r: 8 });
  if (m.goal) items.push(shape('yildiz', 'sari', (m.goal[1] + 0.5) * u, (m.goal[0] + 0.5) * u, u * 0.62));
  items.push({ k: 'robot', x: (m.start[1] + 0.5) * u, y: (m.start[0] + 0.5) * u, size: u * 0.72, dir: m.dir });
  return { w: m.cols * u, h: m.rows * u, items };
}
export const cmdScene = (c: Cmd): Scene => c === 'ileri' ? sc(shape('ok', 'yesil', 50, 50, 64)) : sc([
  { k: 'line', smooth: true, c: c === 'sag' ? 'mavi' : 'turuncu', w: 11, pts: c === 'sag' ? [[28, 82], [30, 44], [62, 34]] : [[72, 82], [70, 44], [38, 34]] },
  shape('ucgen', c === 'sag' ? 'mavi' : 'turuncu', c === 'sag' ? 74 : 26, 34, 34, { rot: c === 'sag' ? 90 : 270 }),
]);
export const programScene = (cmds: readonly Cmd[], numbered = false): Scene => ({ w: cmds.length * 62, h: numbered ? 84 : 60, items: cmds.flatMap((c, i): Item[] => [
  { k: 'rect', x: i * 62 + 3, y: 2, w: 56, h: 56, c: 'beyaz', stroke: 'gri', r: 12 },
  ...cmdScene(c).items.map((it): Item => (it.k === 'line' ? { ...it, w: 6, pts: it.pts.map(([x, y]) => [i * 62 + 5 + x * 0.52, 4 + y * 0.52] as [number, number]) } : it.k === 'shape' ? { ...it, x: i * 62 + 5 + it.x * 0.52, y: 4 + it.y * 0.52, size: it.size * 0.52 } : it)),
  ...(numbered ? [text(i + 1, i * 62 + 31, 74, 18, 'lacivert')] : []),
]) });
