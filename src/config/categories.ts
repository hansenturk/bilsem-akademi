export type CategoryId = 'gorsel' | 'mantik' | 'uzamsal' | 'dikkat' | 'hafiza' | 'sayisal' | 'sozel' | 'kodlama' | 'muzik' | 'sanat';
export interface Category { id: CategoryId; name: string; world: string; color: string; ink: string; soft: string; icon: string; blurb: string; free: boolean }
/** color: dolgu, ink: açık zeminde okunur metin tonu, soft: açık zemin */
export const CATEGORIES: Category[] = [
  { id: 'gorsel', name: 'Görsel Algı', world: 'Şekiller Gezegeni', color: '#3B82F6', ink: '#1D4ED8', soft: '#DBEAFE', icon: 'Shapes', blurb: 'Şekilleri, gölgeleri ve parçaları tanı.', free: true },
  { id: 'mantik', name: 'Mantıksal Akıl Yürütme', world: 'Mantık Ormanı', color: '#22C55E', ink: '#15803D', soft: '#DCFCE7', icon: 'TreePine', blurb: 'Kuralı bul, örüntüyü tamamla.', free: true },
  { id: 'uzamsal', name: 'Uzamsal Zekâ', world: 'Uzay İstasyonu', color: '#6366F1', ink: '#4338CA', soft: '#E0E7FF', icon: 'Box', blurb: 'Döndür, katla, küpleri say.', free: false },
  { id: 'dikkat', name: 'Dikkat ve Konsantrasyon', world: 'Dikkat Vadisi', color: '#F59E0B', ink: '#B45309', soft: '#FEF3C7', icon: 'Eye', blurb: 'Farkı yakala, hedefi seç.', free: true },
  { id: 'hafiza', name: 'Hafıza', world: 'Hafıza Adası', color: '#06B6D4', ink: '#0E7490', soft: '#CFFAFE', icon: 'Brain', blurb: 'Gör, sakla, hatırla.', free: false },
  { id: 'sayisal', name: 'Sayısal Düşünme', world: 'Sayılar Krallığı', color: '#EF4444', ink: '#B91C1C', soft: '#FEE2E2', icon: 'Crown', blurb: 'Sayıların arasındaki ilişkiyi keşfet.', free: false },
  { id: 'sozel', name: 'Sözel Akıl Yürütme', world: 'Kelime Limanı', color: '#EC4899', ink: '#BE185D', soft: '#FCE7F3', icon: 'MessageCircle', blurb: 'Kavramları ve olayları ilişkilendir.', free: false },
  { id: 'kodlama', name: 'Kodlama ve Algoritma', world: 'Kodlama Şehri', color: '#0EA5E9', ink: '#0369A1', soft: '#E0F2FE', icon: 'Bot', blurb: 'Robota komut ver, hedefe ulaştır.', free: false },
  { id: 'muzik', name: 'Müziksel Algı', world: 'Müzik Galaksisi', color: '#8B5CF6', ink: '#6D28D9', soft: '#EDE9FE', icon: 'Music', blurb: 'Dinle, karşılaştır, ritmi tekrarla.', free: false },
  { id: 'sanat', name: 'Görsel Sanatlar ve Yaratıcılık', world: 'Sanat Atölyesi', color: '#F97316', ink: '#C2410C', soft: '#FFEDD5', icon: 'Palette', blurb: 'Çiz, tamamla, hayal et.', free: false },
];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id)!;
