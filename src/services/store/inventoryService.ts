import { Purchase } from '../../types';

const inventory = new Map<string, Set<string>>();
const purchases = new Map<string, Purchase[]>();
const equipped = new Map<string, string | null>();

export const inventoryService = {
  getOwned(userId: string) { return [...(inventory.get(userId) || new Set<string>())]; },
  getEquipped(userId: string) { return equipped.get(userId) || null; },
  getPurchases(userId: string) { return purchases.get(userId) || []; },
  owns(userId: string, productId: string) { return inventory.get(userId)?.has(productId) || false; },
  recordPending(userId: string, purchase: Purchase) { purchases.set(userId, [purchase, ...this.getPurchases(userId)]); },
  markPaid(userId: string, purchaseId: string) {
    const current = this.getPurchases(userId);
    const purchase = current.find(item => item.id === purchaseId);
    if (!purchase) return false;
    purchase.status = 'paid'; purchase.confirmedAt = new Date().toISOString();
    const owned = inventory.get(userId) || new Set<string>(); owned.add(purchase.productId); inventory.set(userId, owned);
    return true;
  },
  equip(userId: string, productId: string | null) { if (productId && !this.owns(userId, productId)) return false; equipped.set(userId, productId); return true; },
};
