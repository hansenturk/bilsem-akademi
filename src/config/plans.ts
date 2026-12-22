import type { Plan } from '../data/schema.ts';
export const FREE_DAILY_QUESTIONS = 20;
export const FREE_GAMES = ['hafiza', 'labirent', 'oruntu', 'hanoi'];
export const PLANS: { id: Plan; name: string; who: string; features: string[] }[] = [
  { id: 'ucretsiz', name: 'Ücretsiz', who: 'Tanımak isteyenler için', features: [`Günde ${FREE_DAILY_QUESTIONS} soru`, '3 eğitim dünyası', '4 zekâ oyunu', '1 mini deneme'] },
  { id: 'premium', name: 'Premium', who: 'Evde düzenli çalışanlar için', features: ['Sınırsız soru', '10 eğitim dünyasının hepsi', 'Bütün denemeler ve sana özel deneme', '15 zekâ oyununun hepsi', 'Ayrıntılı gelişim raporları'] },
  { id: 'kurumsal', name: 'Kurumsal', who: 'Okullar ve eğitim kurumları için', features: ['Premium içeriğin tamamı', 'Öğretmen başına sınıf yönetimi', 'Sınıf koduyla öğrenci katılımı', 'Sınıf raporları ve CSV çıktısı', 'Koltuk sayısına göre lisans'] },
];
