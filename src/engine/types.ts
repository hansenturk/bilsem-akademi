import type { CategoryId } from '../config/categories.ts';
import type { Grade } from '../config/grades.ts';

export type ColorName = 'kirmizi' | 'mavi' | 'sari' | 'yesil' | 'mor' | 'turuncu' | 'pembe' | 'turkuaz' | 'gri' | 'siyah' | 'beyaz' | 'lacivert';
export type ShapeName = 'daire' | 'kare' | 'ucgen' | 'yildiz' | 'kalp' | 'altigen' | 'besgen' | 'eskenar' | 'arti' | 'ay' | 'ok' | 'damla' | 'yarimdaire' | 'yamuk' | 'bayrak' | 'simsek';
export type Fill = 'solid' | 'outline' | 'stripe' | 'dots';
export type SolidName = 'kup' | 'kure' | 'silindir' | 'koni' | 'piramit' | 'prizma';

export type Item =
  | { k: 'shape'; s: ShapeName; x: number; y: number; size: number; c: ColorName; rot?: number; fill?: Fill; flip?: boolean }
  | { k: 'obj'; o: string; x: number; y: number; size: number; rot?: number; sil?: boolean; c?: ColorName; flip?: boolean }
  | { k: 'text'; t: string; x: number; y: number; size: number; c?: ColorName }
  | { k: 'cells'; cells: [number, number][]; x: number; y: number; u: number; c: ColorName }
  | { k: 'rect'; x: number; y: number; w: number; h: number; c?: ColorName; stroke?: ColorName; r?: number; dash?: boolean }
  | { k: 'line'; pts: [number, number][]; c: ColorName; w: number; dash?: boolean; smooth?: boolean }
  | { k: 'iso'; h: number[][]; x: number; y: number; u: number; c: ColorName }
  | { k: 'solid'; s: SolidName; x: number; y: number; size: number; c: ColorName }
  | { k: 'robot'; x: number; y: number; size: number; dir: number };

export interface Scene { w: number; h: number; items: Item[] }
export type Timbre = 'piyano' | 'flut' | 'can' | 'davul' | 'gitar';
export interface Note { f: number; t: number; d: number; w?: Timbre }

export interface Option { id: string; scene?: Scene; text?: string; audio?: Note[]; color?: ColorName; /** Yanlış seçeneğin temsil ettiği olası hata */ why?: string }
export type Cmd = 'ileri' | 'sag' | 'sol';
export interface MazeSpec {
  rows: number; cols: number; walls: string[]; start: [number, number]; dir: number; goal: [number, number];
  mode: 'program' | 'path'; maxCmds: number;
}

export type Play =
  | { type: 'single'; options: Option[] }
  | { type: 'multi'; options: Option[] }
  | { type: 'order'; items: Option[] }
  | { type: 'match'; left: Option[]; right: Option[] }
  | { type: 'drag'; items: Option[]; bins: { id: string; label: string }[] }
  | { type: 'rotate'; item: Item; start: number; step: number }
  | { type: 'jigsaw'; rows: number; cols: number; scene: Scene; start: number[] }
  | { type: 'hotspot'; scene: Scene; spots: { id: string; x: number; y: number; r: number }[]; pick: number }
  | { type: 'grid'; rows: number; cols: number; cells: (Scene | null)[]; pick?: number; fixed?: number[] }
  | { type: 'cards'; faces: Scene[]; deck: number[] }
  | { type: 'color'; options: ColorName[] }
  | { type: 'cups'; cups: number; start: number; swaps: [number, number][]; o: string }
  | { type: 'draw'; starter?: Scene; theme: string }
  | { type: 'rhythm'; beats: number[] }
  | { type: 'maze'; maze: MazeSpec };
export type QuestionType = Play['type'];

/** Sorudan önce gösterilen / dinletilen uyaran */
export type Stimulus = { kind: 'memory'; scene: Scene; ms: number } | { kind: 'sound'; notes: Note[] };

/** single/color/cups: string · multi/grid/hotspot: küme · order/maze: dizi · match/drag: eşleme · rotate: derece · rhythm: ms · jigsaw: yerleşim */
export type Answer = string | string[] | Record<string, string> | number | number[] | null;

export interface Draft {
  prompt: string;
  scene?: Scene;
  stimulus?: Stimulus;
  play: Play;
  answer: Answer;
  explain: string[];
  hint: string;
  time?: number;
}
export interface Question extends Draft {
  id: string;
  grade: Grade;
  category: CategoryId;
  skill: string;
  type: QuestionType;
  level: number;
  time: number;
  xp: number;
  templateId: string;
  seed: string;
}
export interface Ctx { r: import('./rng.ts').Rng; grade: Grade; level: number; /** 0-10.5 birleşik zorluk */ d: number; /** seçenek sayısı */ n: number }
export interface Template {
  id: string; category: CategoryId; name: string; grades: Grade[]; type: QuestionType;
  /** Doğru/yanlış değerlendirmesi olmayan yaratıcı çalışma */
  open?: boolean;
  /** Deneme sınavına uygun değil (süreç odaklı) */
  noExam?: boolean;
  make(c: Ctx): Draft;
}
/** Şablon belirsiz ya da çözümsüz bir taslak ürettiğinde atılır; üretici yeni anahtarla tekrar dener. */
export class Reject extends Error {}
