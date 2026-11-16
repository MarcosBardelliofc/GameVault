import { Game, GameStatus, Platform } from '../../types';
import { localGamesService } from '../catalog/gamesService';
import { supabase } from '../supabase';

export type LibraryStatus = GameStatus;
export const libraryStatuses: LibraryStatus[] = ['completed', 'playing', 'wishlist', 'abandoned', 'paused'];
export const addToLibrary = (game: Game, status: LibraryStatus): Game => ({ ...game, status, addedAt: new Date().toISOString(), featured: false });
export const normalizeLibraryStatus = (status: GameStatus): LibraryStatus => libraryStatuses.includes(status) ? status : 'wishlist';
export const normalizeLibraryGame = (game: Game): Game => ({ ...game, status: normalizeLibraryStatus(game.status), addedAt: game.addedAt || new Date().toISOString() });

type CatalogRow = { id: string; title: string; cover?: string | null; description?: string | null; release_date?: string | null; genres?: string[] | null; platforms?: string[] | null };
type UserGameRow = { id: string; user_id: string; game_id: string; custom_title?: string | null; status: string; rating: number; started_at?: string | null; completed_at?: string | null; hours: number; notes?: string | null; favorite: boolean; created_at?: string | null; games?: CatalogRow | CatalogRow[] | null };

const normalizePlatforms = (platforms: string[] | null | undefined): Platform[] => {
  const validPlatforms: Platform[] = ['PC', 'PlayStation 4', 'PlayStation 5', 'Xbox One', 'Xbox Series X/S', 'Nintendo Switch', 'Nintendo Switch 2', 'Android', 'iOS'];
  return (platforms || []).filter((platform): platform is Platform => validPlatforms.includes(platform as Platform));
};

const gameFromRow = (row: UserGameRow): Game => {
  const catalog = Array.isArray(row.games) ? row.games[0] : row.games;
  const localGame = catalog ? localGamesService.list().find(game => game.title === catalog.title) : undefined;
  const baseGame: Game = localGame || {
    id: catalog?.id || row.game_id,
    title: catalog?.title || row.custom_title || 'Jogo sem título',
    cover: catalog?.cover || '',
    description: catalog?.description || '',
    releaseDate: catalog?.release_date || '',
    genres: catalog?.genres || [],
    platforms: normalizePlatforms(catalog?.platforms),
    status: 'wishlist',
    rating: 0,
    hours: 0,
    notes: '',
    favorite: false,
  };
  return normalizeLibraryGame({
    ...baseGame,
    status: normalizeLibraryStatus(row.status as GameStatus),
    rating: Number(row.rating || 0),
    startedAt: row.started_at || undefined,
    completedAt: row.completed_at || undefined,
    hours: Number(row.hours || 0),
    notes: row.notes || '',
    favorite: Boolean(row.favorite),
    addedAt: row.created_at || undefined,
    featured: false,
  });
};

const findCatalogId = async (game: Game) => {
  const { data, error } = await supabase.from('games').select('id').eq('title', game.title).limit(1);
  if (error) throw error;
  const catalog = (data as CatalogRow[] | null)?.[0];
  if (!catalog) throw new Error(`O jogo "${game.title}" não está disponível no catálogo online.`);
  return catalog.id;
};

const toUserGameRow = (userId: string, catalogId: string, game: Game) => ({
  user_id: userId,
  game_id: catalogId,
  custom_title: null,
  status: normalizeLibraryStatus(game.status),
  rating: game.rating,
  started_at: game.startedAt || null,
  completed_at: game.completedAt || null,
  hours: game.hours,
  notes: game.notes,
  favorite: game.favorite,
});

const libraryRecordIds = new Map<string, string>();
const libraryKey = (userId: string, gameId: string) => `${userId}:${gameId}`;

export const cloudLibraryService = {
  async list(userId: string): Promise<Game[]> {
    const { data, error } = await supabase.from('user_games').select('id, user_id, game_id, custom_title, status, rating, started_at, completed_at, hours, notes, favorite, created_at, games(id, title, cover, description, release_date, genres, platforms)').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) throw error;
    return ((data || []) as UserGameRow[]).map(row => {
      const game = gameFromRow(row);
      libraryRecordIds.set(libraryKey(userId, game.id), row.id);
      return game;
    });
  },

  async add(userId: string, game: Game): Promise<Game> {
    const catalogId = await findCatalogId(game);
    const { error } = await supabase.from('user_games').insert(toUserGameRow(userId, catalogId, game));
    if (error) {
      if (error.code === '23505') throw new Error('Este jogo já está na sua biblioteca.');
      throw error;
    }
    return game;
  },

  async update(userId: string, game: Game): Promise<void> {
    const catalogId = await findCatalogId(game);
    const { error } = await supabase.from('user_games').update(toUserGameRow(userId, catalogId, game)).eq('user_id', userId).eq('game_id', catalogId);
    if (error) throw error;
  },

  async remove(userId: string, game: Game): Promise<void> {
    const recordId = libraryRecordIds.get(libraryKey(userId, game.id));
    const query = recordId
      ? supabase.from('user_games').delete().eq('id', recordId).eq('user_id', userId).select('id')
      : supabase.from('user_games').delete().eq('user_id', userId).eq('game_id', await findCatalogId(game)).select('id');
    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) throw new Error('O jogo não foi encontrado na biblioteca deste usuário.');
    libraryRecordIds.delete(libraryKey(userId, game.id));
  },
};
