import { Purchase, StoreProduct } from '../../types';

export type PixCharge = { purchase: Purchase; qrCode: string | null; copyPaste: string | null; status: 'pending' | 'unavailable' };
export interface PaymentService { createPixCharge(userId: string, product: StoreProduct): Promise<PixCharge>; getStatus(purchaseId: string): Promise<Purchase['status']>; }

const pixRecipientKey = '+5514996184954';
const field = (id: string, value: string) => `${id}${value.length.toString().padStart(2, '0')}${value}`;
const crc16 = (value: string) => {
  let crc = 0xffff;
  for (const character of value) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

const createPixCopyPaste = (amountCents: number, purchaseId: string) => {
  const merchantAccount = field('00', 'BR.GOV.BCB.PIX') + field('01', pixRecipientKey);
  const txid = `GV${purchaseId.replace(/[^A-Z0-9]/gi, '').slice(-20).toUpperCase()}`;
  const payload = [field('00', '01'), field('26', merchantAccount), field('52', '0000'), field('53', '986'), field('54', (amountCents / 100).toFixed(2)), field('58', 'BR'), field('59', 'GAMEVAULT'), field('60', 'SAO PAULO'), field('62', field('05', txid))].join('');
  return `${payload}6304${crc16(`${payload}6304`)}`;
};

// Checkout local de desenvolvimento. Em produção, a confirmação deve vir de um webhook seguro.
export const pixPaymentService: PaymentService = {
  async createPixCharge(userId, product) {
    const purchase: Purchase = { id: `purchase-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, productId: product.id, productName: product.name, amountCents: product.priceCents, status: 'pending', provider: 'pix', createdAt: new Date().toISOString() };
    const copyPaste = createPixCopyPaste(product.priceCents, purchase.id);
    console.info('[GameVault/Payments] Pix charge created', { userId, purchaseId: purchase.id, productId: product.id });
    return { purchase, qrCode: null, copyPaste, status: 'pending' };
  },
  async getStatus() { return 'pending'; },
};

export const unavailablePaymentService = pixPaymentService;
