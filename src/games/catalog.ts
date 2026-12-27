import type { CategoryId } from '../config/categories.ts';
/** skills varsa oyun, soru motorundan canlı üretilen turlarla oynanır; yoksa kendine özgü arayüzü vardır. */
export interface GameDef { id: string; name: string; how: string; category: CategoryId; icon: string; skills?: string[] }
export const GAMES: GameDef[] = [
  { id: 'hafiza', name: 'Hafıza kartları', how: 'Kartları ikişer ikişer çevir, eşleri bul.', category: 'hafiza', icon: 'Brain' },
  { id: 'tangram', name: 'Tangram', how: 'Yedi parçayı sürükle ve döndür, gölgeyi tamamen kapla.', category: 'uzamsal', icon: 'Triangle' },
  { id: 'sudoku', name: 'Görsel sudoku', how: 'Her satırda, sütunda ve kalın çerçevede her şekil bir kez olsun.', category: 'mantik', icon: 'Grid3x3' },
  { id: 'labirent', name: 'Labirent', how: 'Roketi parmağınla ya da ok tuşlarıyla yıldıza götür.', category: 'uzamsal', icon: 'Rocket' },
  { id: 'renk', name: 'Renk sıralama', how: 'Önce bir tüpe, sonra döküleceği tüpe dokun. Her tüpte tek renk kalsın.', category: 'mantik', icon: 'Palette' },
  { id: 'blok', name: 'Blok birleştirme', how: 'Parçaları tahtaya sürükle, hiç boş kare bırakma.', category: 'uzamsal', icon: 'Boxes' },
  { id: 'dondur', name: 'Şekil döndürme', how: 'Karelere dokunup döndür, resmi düzelt.', category: 'uzamsal', icon: 'RotateCw' },
  { id: 'gizli', name: 'Gizli nesne bulma', how: 'İstenen nesneyi kalabalığın içinde bul.', category: 'dikkat', icon: 'Search', skills: ['va-gizli', 'at-hedef'] },
  { id: 'fark', name: 'Fark bulma', how: 'İki resme bak, değişen yerlere dokun.', category: 'dikkat', icon: 'Diff', skills: ['at-fark'] },
  { id: 'robot', name: 'Robot kodlama', how: 'Komutları sırala, robotu yıldıza ulaştır.', category: 'kodlama', icon: 'Bot', skills: ['co-robot'] },
  { id: 'ritim', name: 'Ritim tekrarlama', how: 'Davulları dinle, aynı sırayla ve aynı aralıklarla çal.', category: 'muzik', icon: 'Drum' },
  { id: 'oruntu', name: 'Görsel örüntü', how: 'Kuralı bul, sıradaki şekli seç.', category: 'mantik', icon: 'Shapes', skills: ['lo-dizi', 'lo-matris', 'lo-renk', 'lo-yon'] },
  { id: 'hanoi', name: 'Hanoi Kulesi', how: 'Kuleyi sağdaki direğe taşı. Büyük halka küçüğün üstüne konmaz.', category: 'kodlama', icon: 'TowerControl' },
  { id: 'denge', name: 'Denge bulmacası', how: 'Bütün ağırlıkları kefelere dağıt, terazi dengede kalsın.', category: 'sayisal', icon: 'Scale' },
  { id: 'kup', name: 'Küp ve blok sayma', how: 'Görünmeyen küpleri de düşünerek say.', category: 'uzamsal', icon: 'Box', skills: ['sp-blok', 'sp-gorunum'] },
  { id: 'piksel', name: 'Piksel ressamı', how: 'Örneğe ya da koda bak, doğru kareleri boya.', category: 'kodlama', icon: 'Paintbrush', skills: ['va-kopya', 'co-piksel'] },
  { id: 'dedektif', name: 'Küçük dedektif', how: 'İpuçlarını birleştir, aranan şekli ve kişiyi bul.', category: 'mantik', icon: 'Footprints', skills: ['lo-ipucu', 'lo-kim'] },
  { id: 'bilmece', name: 'Bilmece kutusu', how: 'İki ipucunu dinle, ne olduğunu tahmin et.', category: 'sozel', icon: 'MessageCircle', skills: ['ve-bilmece', 've-hece', 've-harf'] },
  { id: 'hatirla', name: 'Aklında tut', how: 'Bak, sakla, sonra hepsini hatırla.', category: 'hafiza', icon: 'Library', skills: ['me-liste', 'me-es', 'me-tersayi'] },
];
export const STAGES_PER_GAME = 5;
/** 1 (1. sınıf, 1. aşama) - 8 (4. sınıf, 5. aşama) */
export const difficulty = (grade: number, stage: number) => grade + stage - 1;
