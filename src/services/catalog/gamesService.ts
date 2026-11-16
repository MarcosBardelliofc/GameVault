import { Game, Platform } from '../../types';
import { supabase } from '../supabase';
import { gamesCatalog } from './gamesCatalog';

export interface GamesService { list(): Game[]; findById(id: string): Game | undefined; }
export const localGamesService: GamesService = { list: () => gamesCatalog, findById: id => gamesCatalog.find(game => game.id === id) };

type CatalogRow = { id: string; title: string; cover?: string | null; description?: string | null; release_date?: string | null; genres?: string[] | null; platforms?: string[] | null };

const validPlatforms: Platform[] = ['PC', 'PlayStation 4', 'PlayStation 5', 'Xbox One', 'Xbox Series X/S', 'Nintendo Switch', 'Nintendo Switch 2', 'Android', 'iOS'];
const normalizePlatforms = (platforms: string[] | null | undefined): Platform[] => (platforms || []).filter((platform): platform is Platform => validPlatforms.includes(platform as Platform));
const titleKey = (title: string) => title.trim().toLocaleLowerCase();

const mapCatalogRow = (row: CatalogRow): Game => {
  const localGame = gamesCatalog.find(game => titleKey(game.title) === titleKey(row.title));
  return {
    ...(localGame || { id: row.id, status: 'wishlist' as const, rating: 0, hours: 0, notes: '', favorite: false }),
    id: localGame?.id || row.id,
    title: row.title,
    cover: row.cover || localGame?.cover || '',
    description: row.description || localGame?.description || '',
    releaseDate: row.release_date || localGame?.releaseDate || '',
    genres: row.genres || localGame?.genres || [],
    platforms: normalizePlatforms(row.platforms || localGame?.platforms),
  };
};

const mapRemoteCatalog = (rows: CatalogRow[]): Game[] => {
  const byTitle = new Map<string, Game>();
  rows.forEach(row => {
    const game = mapCatalogRow(row);
    if (!byTitle.has(titleKey(game.title))) byTitle.set(titleKey(game.title), game);
  });

  const orderedLocalGames = gamesCatalog
    .map(game => byTitle.get(titleKey(game.title)) || game)
    .filter((game, index, all) => all.findIndex(item => titleKey(item.title) === titleKey(game.title)) === index);
  const localTitles = new Set(gamesCatalog.map(game => titleKey(game.title)));
  const additionalRemoteGames = rows
    .map(mapCatalogRow)
    .filter(game => !localTitles.has(titleKey(game.title)))
    .filter((game, index, all) => all.findIndex(item => titleKey(item.title) === titleKey(game.title)) === index);
  return [...orderedLocalGames, ...additionalRemoteGames];
};

let remoteCatalogCache: Game[] | null = null;
let remoteCatalogRequest: Promise<Game[]> | null = null;

export const remoteCatalogService = {
  async list(): Promise<Game[]> {
    if (remoteCatalogCache) return remoteCatalogCache;
    if (remoteCatalogRequest) return remoteCatalogRequest;

    const request = Promise.resolve(supabase
      .from('games')
      .select('id, title, cover, description, release_date, genres, platforms')
      .order('title', { ascending: true })
      .then(({ data, error }) => {
        if (error) throw error;
        const catalog = mapRemoteCatalog((data || []) as CatalogRow[]);
        if (!catalog.length) throw new Error('O catálogo remoto está vazio.');
        remoteCatalogCache = catalog;
        return catalog;
      }))
      .catch((error: unknown) => {
        remoteCatalogRequest = null;
        throw error;
      });

    remoteCatalogRequest = request;
    return request;
  },
};
