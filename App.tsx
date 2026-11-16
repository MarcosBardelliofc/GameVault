import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { GamesProvider } from './src/contexts/GamesContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthScreen } from './src/screens/AuthScreen';
import { colors } from './src/constants/theme';

export default function App() {
  return <SafeAreaProvider><AuthProvider><GamesProvider><Root /></GamesProvider></AuthProvider><StatusBar style="light" /></SafeAreaProvider>;
}
function Root() { const { profile, loading } = useAuth(); useEffect(() => { if (!loading) console.info('[GameVault/Auth] navigation decision', { destination: profile ? 'Home' : 'Login' }); }, [loading, profile]); if (loading) return <View style={styles.loading}><ActivityIndicator color={colors.primary} size="large" /></View>; return profile ? <AppNavigator /> : <AuthScreen />; }
const styles = StyleSheet.create({ loading: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' } });
