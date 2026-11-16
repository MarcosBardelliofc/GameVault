import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { localGamesService, remoteCatalogService } from '../services/catalog/gamesService';
import { addToLibrary, cloudLibraryService, normalizeLibraryStatus } from '../services/library/gameLibraryService';
import { useAuth } from './AuthContext';
import { Game, GameStatus } from '../types';

type GamesContextValue = { catalog: Game[]; games: Game[]; loading: boolean; addGame: (game: Game, status?: GameStatus) => void; updateGame: (game: Game) => void; updateStatus: (id: string, status: GameStatus) => void; toggleFeatured: (id: string) => void; removeGame: (id: string) => void; toggleFavorite: (id: string) => void; stats: { total: number; completed: number; playing: number; wishlist: number; abandoned: number; paused: number; favorites: number; average: number; platform: string } };
const GamesContext = createContext<GamesContextValue>({} as GamesContextValue);

export function GamesProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const [catalog, setCatalog] = useState<Game[]>(() => localGamesService.list());
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void remoteCatalogService.list()
      .then(remoteCatalog => { if (!cancelled) setCatalog(remoteCatalog); })
      .catch(error => console.error('[GameVault/Catalog] remote data load failed; keeping local catalog', error));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!profile?.id) {
      void Promise.resolve().then(() => {
        if (cancelled) return;
        setGames([]);
        setLoading(false);
      });
      return () => { cancelled = true; };
    }

    void Promise.resolve().then(() => { if (!cancelled) setLoading(true); });
    void cloudLibraryService.list(profile.id)
      .then(remoteGames => { if (!cancelled) setGames(remoteGames); })
      .catch(error => {
        console.error('[GameVault/Games] cloud data load failed', error);
        if (!cancelled) setGames([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [profile?.id]);

  const reportSyncError = (operation: string, error: unknown) => {
    console.error(`[GameVault/Games] ${operation} failed`, error);
  };

  const addGame = (game: Game, status: GameStatus = 'wishlist') => {
    if (!profile?.id || games.some(item => item.id === game.id)) return;
    const nextGame = addToLibrary(game, normalizeLibraryStatus(status));
    setGames(current => current.some(item => item.id === game.id) ? current : [nextGame, ...current]);
    void cloudLibraryService.add(profile.id, nextGame).catch(error => {
      reportSyncError('add', error);
      setGames(current => current.filter(item => item.id !== nextGame.id));
    });
  };

  const updateGame = (game: Game) => {
    if (!profile?.id) return;
    const previous = games.find(item => item.id === game.id);
    if (!previous) return;
    const nextGame = { ...game, status: normalizeLibraryStatus(game.status) };
    setGames(current => current.map(item => item.id === game.id ? nextGame : item));
    void cloudLibraryService.update(profile.id, nextGame).catch(error => {
      reportSyncError('update', error);
      setGames(current => current.map(item => item.id === previous.id ? previous : item));
    });
  };

  const updateStatus = (id: string, status: GameStatus) => {
    const game = games.find(item => item.id === id);
    if (game) updateGame({ ...game, status: normalizeLibraryStatus(status) });
  };

  const toggleFeatured = (id: string) => setGames(current => {
    const selected = current.find(item => item.id === id);
    if (!selected) return current;
    if (!selected.featured && current.filter(item => item.featured).length >= 6) return current;
    return current.map(item => item.id === id ? { ...item, featured: !item.featured } : item);
  });

  const removeGame = async (id: string) => {
    if (!profile?.id) return;
    const previous = games.find(item => item.id === id);
    if (!previous) return;
    try {
      await cloudLibraryService.remove(profile.id, previous);
      setGames(current => current.filter(item => item.id !== id));
    } catch (error) {
      reportSyncError('remove', error);
    }
  };

  const toggleFavorite = (id: string) => {
    const game = games.find(item => item.id === id);
    if (game) updateGame({ ...game, favorite: !game.favorite });
  };

  const stats = useMemo(() => {
    const count = (status: GameStatus) => games.filter(game => game.status === status).length;
    const platformCounts = games.flatMap(game => game.platforms).reduce<Record<string, number>>((result, platform) => ({ ...result, [platform]: (result[platform] || 0) + 1 }), {});
    const rated = games.filter(game => game.rating > 0);
    return { total: games.length, completed: count('completed'), playing: count('playing'), wishlist: count('wishlist'), abandoned: count('abandoned'), paused: count('paused'), favorites: games.filter(game => game.favorite).length, average: rated.length ? rated.reduce((sum, game) => sum + game.rating, 0) / rated.length : 0, platform: Object.entries(platformCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—' };
  }, [games]);

  return <GamesContext.Provider value={{ catalog, games, loading, addGame, updateGame, updateStatus, toggleFeatured, removeGame, toggleFavorite, stats }}>{children}</GamesContext.Provider>;
}

export const useGames = () => useContext(GamesContext);
