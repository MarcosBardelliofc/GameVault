import React, { useState } from 'react';
import { Alert, Image, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '../components/Button';
import { ProfileFrame } from '../components/ProfileFrame';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useGames } from '../contexts/GamesContext';
import { inventoryService } from '../services/store/inventoryService';
import { formatPrice, storeProducts } from '../services/store/storeService';
import { Game, STATUS_LABELS } from '../types';

type ProfileTab = 'overview' | 'games' | 'inventory';
const tabs: [ProfileTab, string][] = [['overview', 'Visão geral'], ['games', 'Meus Jogos'], ['inventory', 'Inventário']];
const usernameColors = ['#F7F5FF', '#8B5CF6', '#EC4899', '#3B82F6', '#EF4444', '#22C55E', '#FACC15', '#22D3EE', '#F97316'];

export function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAuth();
  const { games, stats, toggleFeatured } = useGames();
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [usernameColor, setUsernameColor] = useState(profile?.usernameColor || colors.text);
  const [colorDraft, setColorDraft] = useState(usernameColor);
  const [colorModal, setColorModal] = useState(false);
  const [bioDraft, setBioDraft] = useState(bio);
  const [bioModal, setBioModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [choosing, setChoosing] = useState<'avatar' | 'banner' | null>(null);
  const [, setInventoryVersion] = useState(0);
  const ownedProducts = profile ? inventoryService.getOwned(profile.id).map(id => storeProducts.find(product => product.id === id)).filter((product): product is typeof storeProducts[number] => Boolean(product)) : [];
  const equipped = profile ? storeProducts.find(product => product.id === inventoryService.getEquipped(profile.id)) : undefined;

  const chooseImage = async (kind: 'avatar' | 'banner', camera = false) => {
    if (choosing || saving) return;
    setChoosing(kind);
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          camera
            ? 'Permita o acesso à câmera para tirar uma foto de perfil ou banner.'
            : 'Permita o acesso às fotos para escolher uma imagem de perfil ou banner.',
        );
        return;
      }

      const options = { allowsEditing: true, aspect: kind === 'avatar' ? [1, 1] as [number, number] : [16, 7] as [number, number], quality: 0.8 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync({ ...options, mediaTypes: ['images'] });
      if (!result.canceled) await updateProfile(kind === 'avatar' ? { avatarUrl: result.assets[0].uri } : { bannerUrl: result.assets[0].uri });
    } catch (error) {
      console.error('[GamerHub/Profile] image selection failed', error instanceof Error ? error.message : 'unknown error');
      Alert.alert('Não foi possível selecionar', 'Verifique a permissão de fotos e tente novamente.');
    } finally {
      setChoosing(null);
    }
  };

  const chooseWithOptions = (kind: 'avatar' | 'banner') => Alert.alert(kind === 'avatar' ? 'Foto de perfil' : 'Banner', 'Escolha a origem da imagem.', [
    { text: 'Galeria', onPress: () => void chooseImage(kind) },
    { text: 'Câmera', onPress: () => void chooseImage(kind, true) },
    { text: 'Cancelar', style: 'cancel' },
  ]);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateProfile({ username: username.trim() || profile?.username, bio, usernameColor });
      Alert.alert('Perfil salvo', 'Suas alterações foram salvas nesta sessão de desenvolvimento.');
    } catch (error) {
      console.error('[GamerHub/Profile] profile save failed', error instanceof Error ? error.message : 'unknown error');
      Alert.alert('Não foi possível salvar', 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return null;
  return <Screen>
    <Text style={styles.title}>Seu perfil</Text>
    <Text style={styles.subtitle}>{profile.email}</Text>
    <View style={styles.tabs}>{tabs.map(([value, label]) => <Pressable key={value} onPress={() => setTab(value)} style={[styles.tab, tab === value && styles.activeTab]}><Text style={styles.tabText}>{label}</Text></Pressable>)}</View>
    {tab === 'overview' && <Overview profile={profile} games={games} stats={stats} equipped={equipped} onFeature={toggleFeatured} onAvatar={() => chooseWithOptions('avatar')} onBanner={() => chooseWithOptions('banner')} username={username} bio={bio} usernameColor={usernameColor} onNamePress={() => { setColorDraft(usernameColor); setColorModal(true); }} onBioPress={() => { setBioDraft(bio); setBioModal(true); }} onUsername={setUsername} onBio={setBio} onSave={save} saving={saving} choosing={choosing} />}
    {tab === 'games' && <GamesPanel games={games} onFeature={toggleFeatured} />}
    {tab === 'inventory' && <InventoryPanel products={ownedProducts} equipped={equipped?.id || null} onEquip={productId => { inventoryService.equip(profile.id, productId); setInventoryVersion(value => value + 1); }} />}
    <Button title="Sair da conta" onPress={signOut} secondary loading={saving || Boolean(choosing)} />
    <Modal visible={colorModal} transparent animationType="fade" onRequestClose={() => { setUsernameColor(profile.usernameColor || colors.text); setColorModal(false); }}><View style={styles.modalBackdrop}><View style={styles.editorModal}><Text style={styles.modalTitle}>Cor do nome</Text><Text style={[styles.namePreview, { color: colorDraft }]}>{profile.username}</Text><View style={styles.colorGrid}>{usernameColors.map(color => <Pressable key={color} onPress={() => { setColorDraft(color); setUsernameColor(color); }} style={[styles.colorOption, { backgroundColor: color }, colorDraft === color && styles.colorSelected]} />)}</View><View style={styles.modalActions}><Button title="Cancelar" onPress={() => { setUsernameColor(profile.usernameColor || colors.text); setColorModal(false); }} secondary /><Button title="Salvar" onPress={() => { setColorModal(false); void updateProfile({ usernameColor: colorDraft }); }} /></View></View></View></Modal>
    <Modal visible={bioModal} transparent animationType="fade" onRequestClose={() => setBioModal(false)}><View style={styles.modalBackdrop}><View style={styles.editorModal}><Text style={styles.modalTitle}>Editar biografia</Text><TextInput value={bioDraft} onChangeText={value => setBioDraft(value.slice(0, 200))} maxLength={200} multiline autoFocus style={[styles.input, styles.bioInput]} placeholder="Adicionar biografia" placeholderTextColor={colors.muted} /><Text style={styles.characterCount}>{bioDraft.length}/200</Text><View style={styles.modalActions}><Button title="Cancelar" onPress={() => setBioModal(false)} secondary /><Button title="Salvar" onPress={() => { setBio(bioDraft); setBioModal(false); void updateProfile({ bio: bioDraft }); }} /></View></View></View></Modal>
  </Screen>;
}

function Overview({ profile, games, stats, equipped, onFeature, onAvatar, onBanner, username, bio, usernameColor, onNamePress, onBioPress, onUsername, onBio, onSave, saving, choosing }: { profile: NonNullable<ReturnType<typeof useAuth>['profile']>; games: Game[]; stats: ReturnType<typeof useGames>['stats']; equipped?: typeof storeProducts[number]; onFeature: (id: string) => void; onAvatar: () => void; onBanner: () => void; username: string; bio: string; usernameColor: string; onNamePress: () => void; onBioPress: () => void; onUsername: (value: string) => void; onBio: (value: string) => void; onSave: () => void; saving: boolean; choosing: 'avatar' | 'banner' | null }) {
  const featured = games.filter(game => game.featured).slice(0, 6);
  return <View>
    <Pressable onPress={onBanner} disabled={Boolean(choosing)} style={styles.bannerPressable}>{profile.bannerUrl ? <Image source={{ uri: profile.bannerUrl }} style={styles.banner} resizeMode="cover" /> : <View style={styles.bannerPlaceholder}><Text style={styles.imageHint}>Adicionar banner</Text></View>}<View style={styles.bannerEdit}><Text style={styles.imageEditText}>{choosing === 'banner' ? 'Abrindo…' : 'Editar banner'}</Text></View></Pressable>
    <Pressable onPress={onAvatar} disabled={Boolean(choosing)} style={styles.avatarPosition}><ProfileFrame product={equipped} size={86}>{profile.avatarUrl ? <Image source={{ uri: profile.avatarUrl }} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{profile.username.slice(0, 1).toUpperCase()}</Text>}</ProfileFrame><View style={styles.avatarEdit}><Text style={styles.avatarEditText}>{choosing === 'avatar' ? '…' : '＋'}</Text></View></Pressable>
    <Pressable onPress={onNamePress}><Text style={[styles.profileName, { color: usernameColor }]}>{profile.username}</Text></Pressable>
    <Pressable onPress={onBioPress}><Text style={styles.bioText}>{profile.bio || 'Adicionar biografia'}</Text></Pressable>
    <View style={styles.stats}><Text style={styles.stat}>{stats.total}{'\n'}<Text style={styles.statLabel}>jogos</Text></Text><Text style={styles.stat}>{stats.playing}{'\n'}<Text style={styles.statLabel}>jogando</Text></Text><Text style={styles.stat}>{stats.completed}{'\n'}<Text style={styles.statLabel}>zerados</Text></Text></View>
    <Text style={styles.sectionTitle}>Jogos em destaque ({featured.length}/6)</Text>
    {featured.length ? <View style={styles.featuredGrid}>{featured.map(game => <Pressable key={game.id} style={styles.featuredCard} onPress={() => onFeature(game.id)}><Image source={{ uri: game.cover }} style={styles.featuredCover} /><Text style={styles.featuredTitle} numberOfLines={2}>{game.title}</Text><Text style={styles.featuredRemove}>Remover</Text></Pressable>)}</View> : <Text style={styles.note}>Escolha jogos na aba Meus Jogos para destacá-los.</Text>}
    <Text style={styles.sectionTitle}>Editar perfil</Text>
    <Text style={styles.label}>Nome de usuário</Text><TextInput value={username} onChangeText={onUsername} style={styles.input} placeholderTextColor={colors.muted} />
    <Text style={styles.label}>Biografia</Text><TextInput value={bio} onChangeText={onBio} style={[styles.input, styles.bioInput]} multiline placeholder="Conte um pouco sobre você" placeholderTextColor={colors.muted} />
    <Button title="Salvar alterações" onPress={onSave} loading={saving} />
    <Text style={styles.note}>Toque na foto ou no banner para escolher uma imagem. No modo temporário, as alterações ficam apenas nesta sessão.</Text>
  </View>;
}

function GamesPanel({ games, onFeature }: { games: Game[]; onFeature: (id: string) => void }) {
  return <View><Text style={styles.note}>Destaques: {games.filter(game => game.featured).length}/6. Os jogos destacados aparecem na Visão geral.</Text>{games.length ? games.map(game => <View key={game.id} style={styles.gameRow}><Image source={{ uri: game.cover }} style={styles.gameCover} /><View style={styles.gameInfo}><Text style={styles.listTitle}>{game.title}</Text><Text style={styles.meta}>{STATUS_LABELS[game.status]} · {game.platforms[0]}</Text><Pressable onPress={() => onFeature(game.id)}><Text style={styles.link}>{game.featured ? '★ Remover destaque' : 'Destacar no perfil'}</Text></Pressable></View></View>) : <Text style={styles.note}>Adicione jogos pelo Catálogo.</Text>}</View>;
}

function InventoryPanel({ products, equipped, onEquip }: { products: typeof storeProducts; equipped: string | null; onEquip: (id: string | null) => void }) {
  return <View>{products.length ? products.map(product => <Pressable key={product.id} onPress={() => onEquip(equipped === product.id ? null : product.id)} style={styles.inventoryRow}><ProfileFrame product={product} size={58} /><View style={styles.gameInfo}><Text style={styles.listTitle}>{product.name}</Text><Text style={styles.meta}>{formatPrice(product.priceCents)} · permanente</Text><Text style={styles.link}>{equipped === product.id ? 'Desequipar' : 'Equipar'}</Text></View></Pressable>) : <Text style={styles.note}>Nenhum item pago confirmado. Compras pendentes não entram no inventário.</Text>}</View>;
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 28, fontWeight: '900' }, subtitle: { color: colors.muted, marginTop: 5, marginBottom: spacing.md }, tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: spacing.md }, tab: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 8 }, activeTab: { backgroundColor: colors.primary }, tabText: { color: colors.text, fontSize: 11, fontWeight: '800' }, bannerPressable: { position: 'relative' }, banner: { height: 150, borderRadius: 18, backgroundColor: colors.surface2 }, bannerPlaceholder: { height: 150, borderRadius: 18, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, imageHint: { color: colors.muted, fontWeight: '800' }, bannerEdit: { position: 'absolute', right: 10, bottom: 10, backgroundColor: '#0009', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }, imageEditText: { color: colors.white, fontSize: 11, fontWeight: '800' }, avatarPosition: { alignSelf: 'flex-start', marginTop: -35, marginLeft: spacing.md, position: 'relative' }, avatarImage: { width: '100%', height: '100%', borderRadius: 100 }, avatarText: { color: colors.white, fontWeight: '900', fontSize: 24 }, avatarEdit: { position: 'absolute', right: -3, bottom: -3, width: 27, height: 27, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center' }, avatarEditText: { color: colors.white, fontSize: 18, fontWeight: '900' }, profileName: { fontSize: 23, fontWeight: '900', marginTop: 10 }, bioText: { color: colors.muted, marginTop: 5, lineHeight: 20 }, stats: { flexDirection: 'row', gap: 10, marginVertical: spacing.md }, stat: { color: colors.text, backgroundColor: colors.surface, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 8, minHeight: 78, flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontWeight: '900', fontSize: 20 }, statLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' }, sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '900', marginBottom: 8, marginTop: spacing.md }, featuredGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, featuredCard: { width: '31%', backgroundColor: colors.surface, borderRadius: 12, padding: 6 }, featuredCover: { width: '100%', height: 108, borderRadius: 8, backgroundColor: colors.surface2 }, featuredTitle: { color: colors.text, fontSize: 11, fontWeight: '800', marginTop: 5 }, featuredRemove: { color: colors.primary, fontSize: 10, marginTop: 4 }, gameRow: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 14, marginBottom: 10, overflow: 'hidden' }, gameCover: { width: 70, height: 90 }, gameInfo: { flex: 1, padding: 10 }, listTitle: { color: colors.text, fontWeight: '800' }, meta: { color: colors.muted, fontSize: 11, marginTop: 5 }, link: { color: colors.primary, fontSize: 12, fontWeight: '800', marginTop: 7 }, label: { color: colors.muted, marginTop: spacing.lg, marginBottom: 7, fontSize: 13 }, input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, borderColor: colors.border, borderWidth: 1, padding: 14 }, bioInput: { minHeight: 100, textAlignVertical: 'top' }, note: { color: colors.muted, lineHeight: 19, marginVertical: spacing.md }, inventoryRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 14, padding: 10, marginBottom: 10 }, modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: '#0009' }, editorModal: { backgroundColor: colors.background, borderRadius: 20, padding: spacing.md, borderWidth: 1, borderColor: colors.border }, modalTitle: { color: colors.text, fontSize: 18, fontWeight: '900' }, namePreview: { fontSize: 24, fontWeight: '900', marginVertical: spacing.md }, colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: spacing.md }, colorOption: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.surface2 }, colorSelected: { borderColor: colors.white, borderWidth: 4 }, modalActions: { flexDirection: 'row', gap: 8 }, characterCount: { color: colors.muted, textAlign: 'right', fontSize: 11, marginTop: 5 }
});
