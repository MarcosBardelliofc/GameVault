export type GameStatus = 'completed' | 'playing' | 'wishlist' | 'abandoned' | 'paused';
export type Platform = 'PC' | 'PlayStation 4' | 'PlayStation 5' | 'Xbox One' | 'Xbox Series X/S' | 'Nintendo Switch' | 'Nintendo Switch 2' | 'Android' | 'iOS';

export type Game = {
  id: string; title: string; cover: string; description: string; releaseDate: string; genres: string[]; platforms: Platform[];
  status: GameStatus; rating: number; startedAt?: string; completedAt?: string; hours: number; notes: string; favorite: boolean; addedAt?: string; featured?: boolean;
};

export type Profile = { id: string; username: string; email: string; avatarUrl?: string; bannerUrl?: string; usernameColor?: string; bio: string; createdAt: string };

export const STATUS_LABELS: Record<GameStatus, string> = { completed: 'Zerado', playing: 'Jogando', wishlist: 'Quero jogar', abandoned: 'Abandonado', paused: 'Pausado' };
export const PLATFORMS: Platform[] = ['PC', 'PlayStation 4', 'PlayStation 5', 'Xbox One', 'Xbox Series X/S', 'Nintendo Switch', 'Nintendo Switch 2', 'Android', 'iOS'];

export type StoreRarity = 'basic' | 'intermediate' | 'advanced' | 'special' | 'legendary';
export type StoreProduct = { id: string; name: string; description: string; style: string; rarity: StoreRarity; priceCents: number; preview: string; animated?: boolean };
export type PurchaseStatus = 'pending' | 'paid' | 'failed' | 'cancelled';
export type Purchase = { id: string; productId: string; productName: string; amountCents: number; status: PurchaseStatus; provider: 'pix'; createdAt: string; confirmedAt?: string };
