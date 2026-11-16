import { StoreProduct } from '../../types';

export const storeProducts: StoreProduct[] = [
  { id: 'frame-neon-purple', name: 'Neon Roxo', description: 'Brilho violeta para destacar seu perfil.', style: 'Neon roxo', rarity: 'basic', priceCents: 200, preview: '#8B5CF6' },
  { id: 'frame-neon-pink', name: 'Neon Rosa', description: 'Uma moldura rosa vibrante e energética.', style: 'Neon rosa', rarity: 'basic', priceCents: 200, preview: '#EC4899' },
  { id: 'frame-fire', name: 'Fogo', description: 'Chamas quentes para jogadores intensos.', style: 'Fogo', rarity: 'intermediate', priceCents: 400, preview: '#F97316' },
  { id: 'frame-electric', name: 'Elétrica', description: 'Descargas elétricas em movimento.', style: 'Elétrica', rarity: 'intermediate', priceCents: 400, preview: '#38BDF8' },
  { id: 'frame-cyberpunk', name: 'Cyberpunk', description: 'Visual urbano com assinatura futurista.', style: 'Cyberpunk', rarity: 'advanced', priceCents: 600, preview: '#22D3EE' },
  { id: 'frame-rgb', name: 'RGB', description: 'Cores em ciclo para um perfil chamativo.', style: 'RGB', rarity: 'advanced', priceCents: 600, preview: '#A855F7' },
  { id: 'frame-crystal', name: 'Cristal', description: 'Acabamento translúcido e elegante.', style: 'Cristal', rarity: 'special', priceCents: 800, preview: '#BAE6FD' },
  { id: 'frame-galaxy', name: 'Galáxia', description: 'Um universo inteiro ao redor do avatar.', style: 'Galáxia', rarity: 'special', priceCents: 800, preview: '#6366F1' },
  { id: 'frame-golden', name: 'Dourada', description: 'Presença clássica para perfis lendários.', style: 'Dourada', rarity: 'special', priceCents: 800, preview: '#FACC15' },
  { id: 'frame-legendary', name: 'Lendária', description: 'A moldura mais rara do GamerHub.', style: 'Lendária animada', rarity: 'legendary', priceCents: 1000, preview: '#F0ABFC', animated: true },
];

export const rarityLabels = { basic: 'Básica', intermediate: 'Intermediária', advanced: 'Avançada', special: 'Especial', legendary: 'Lendária' } as const;
export const formatPrice = (priceCents: number) => `R$ ${(priceCents / 100).toFixed(2).replace('.', ',')}`;
