import type { Plan } from '../data/schema.ts';
/** Ödeme sağlayıcı sözleşmesi. iyzico / PayTR bağdaştırıcıları sunucu tarafında bu arayüzü uygular; kart bilgisi hiçbir zaman bu uygulamadan geçmez. */
export interface PaymentProvider { id: 'yok' | 'iyzico' | 'paytr'; ready: boolean; checkout(plan: Plan, ownerId: string): Promise<{ status: 'yonlendir' | 'kapali'; url?: string; message: string }> }
const none: PaymentProvider = { id: 'yok', ready: false, async checkout() { return { status: 'kapali', message: 'Bu sürümde bir ödeme sağlayıcısı bağlı değil. Hiçbir ücret alınmaz ve kart bilgisi istenmez. Üyelikler şimdilik yönetici tarafından tanımlanır.' }; } };
export const payment: PaymentProvider = none;
