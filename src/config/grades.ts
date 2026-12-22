export type Grade = 1 | 2 | 3 | 4;
export const GRADES: { id: Grade; name: string; age: string; program: string; blurb: string }[] = [
  { id: 1, name: '1. sınıf', age: '6-7 yaş', program: 'BİLSEM hazırlık', blurb: 'Büyük şekiller, sesli yönergeler ve kısa oyunlar.' },
  { id: 2, name: '2. sınıf', age: '7-8 yaş', program: 'BİLSEM hazırlık', blurb: 'Örüntüler, simetri ve ilk iki aşamalı sorular.' },
  { id: 3, name: '3. sınıf', age: '8-9 yaş', program: 'BİLSEM hazırlık', blurb: 'Matrisler, küpler ve çok kurallı mantık.' },
  { id: 4, name: '4. sınıf', age: '9-10 yaş', program: 'İleri zihinsel beceri', blurb: 'Soyut düşünme, algoritmalar ve zorlu bulmacalar.' },
];
