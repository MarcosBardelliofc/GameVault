import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { CatalogScreen } from '../screens/CatalogScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { StoreScreen } from '../screens/StoreScreen';

const Tabs = createBottomTabNavigator();

export function AppNavigator() {
  useEffect(() => {
    console.info('[GameVault/Auth] Home navigator rendered');
  }, []);

  return <NavigationContainer theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary } }}><Tabs.Navigator screenOptions={({ route }) => ({ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 8 }, tabBarIcon: ({ color, size }) => <Ionicons name={({ Início: 'home', Biblioteca: 'library', Catálogo: 'grid', Estatísticas: 'stats-chart', Perfil: 'person', Loja: 'storefront' } as any)[route.name]} color={color} size={size} /> })}><Tabs.Screen name="Início" component={HomeScreen} /><Tabs.Screen name="Biblioteca" component={LibraryScreen} /><Tabs.Screen name="Catálogo" component={CatalogScreen} /><Tabs.Screen name="Estatísticas" component={StatsScreen} /><Tabs.Screen name="Loja" component={StoreScreen} /><Tabs.Screen name="Perfil" component={ProfileScreen} /></Tabs.Navigator></NavigationContainer>;
}
