/** Resmî süreç metni kod değişmeden yönetici panelinden güncellenir (platform_settings: official_info). */
export interface OfficialInfo { text: string; url: string; checkedAt: string }
export const OFFICIAL_DEFAULT: OfficialInfo = {
  text: 'BİLSEM aday gösterme, ön değerlendirme ve bireysel değerlendirme koşulları her yıl MEB tarafından yayımlanan kılavuzla belirlenir. Başvuru tarihleri, sınıf düzeyleri ve değerlendirme biçimi değişebilir. Kesin bilgi için yalnızca güncel kılavuza ve okulunuza başvurun.',
  url: 'https://orgm.meb.gov.tr', checkedAt: '',
};
export const DISCLAIMER = 'Bu platform bağımsız bir eğitim uygulamasıdır. Millî Eğitim Bakanlığı veya BİLSEM ile resmî bir bağlantısı yoktur. Sorular özgündür; gerçek sınav soruları değildir. Sonuçlar bir zekâ puanı, tanı ya da kazanma tahmini sunmaz.';
