import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useGames } from '../contexts/GamesContext';

export function HomeScreen() {
  const { profile } = useAuth();
  const { stats } = useGames();
  return <Screen>
    <View style={styles.header}><View><Text style={styles.eyebrow}>BEM-VINDO DE VOLTA</Text><Text style={styles.greeting}>Ola, {profile?.username || 'gamer'}!</Text></View><View style={styles.avatar}><Text style={styles.avatarText}>{(profile?.username || 'G').slice(0, 1).toUpperCase()}</Text></View></View>
    <View style={styles.hero}><Image source={require('../../assets/gamevault-logo.png')} style={styles.heroLogo} resizeMode="contain" /><Text style={styles.heroTitle}>Sua biblioteca em um so lugar.</Text><Text style={styles.heroText}>Acompanhe cada fase da sua jornada.</Text></View>
    <View style={styles.grid}>{[['library-outline', stats.total, 'Jogos'], ['trophy-outline', stats.completed, 'Zerados'], ['game-controller-outline', stats.playing, 'Jogando'], ['bookmark-outline', stats.wishlist, 'Quero jogar']].map(([icon, value, label]) => <View style={styles.stat} key={String(label)}><Ionicons name={icon as any} color={colors.primary} size={22} /><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>)}</View>
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  greeting: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 5 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: colors.white, fontWeight: '900', fontSize: 20 },
  hero: { backgroundColor: colors.surface2, borderRadius: 20, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  heroLogo: { width: 112, height: 126, borderRadius: 20, marginBottom: spacing.sm },
  heroTitle: { color: colors.text, fontSize: 25, fontWeight: '900', lineHeight: 31, textAlign: 'center' },
  heroText: { color: colors.muted, marginTop: 10, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: spacing.lg },
  stat: { width: '48%', backgroundColor: colors.surface, borderRadius: 16, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  statValue: { color: colors.text, fontSize: 25, fontWeight: '800', marginTop: 12 },
  statLabel: { color: colors.muted, marginTop: 3 },
});
