import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { StoreProduct } from '../types';

export function ProfileFrame({ product, size = 86, children }: { product?: StoreProduct; size?: number; children?: React.ReactNode }) {
  const [pulse] = useState(() => new Animated.Value(0));
  const animated = Boolean(product?.animated || product?.style.toLowerCase().includes('neon') || product?.style === 'RGB');
  const radius = size / 2;

  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: false }),
      Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [animated, pulse]);

  const color = product?.preview || colors.primary;
  const glow = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] });
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] });
  return <Animated.View style={[styles.frame, { width: size, height: size, borderRadius: radius, borderColor: color, shadowColor: color, opacity: glow, transform: [{ scale }] }]}>
    {product?.style === 'Galáxia' && <Text style={[styles.effect, { color }]}>✦</Text>}
    {product?.style === 'Fogo' && <Text style={[styles.effect, styles.fire]}>✦</Text>}
    {product?.style === 'RGB' && <View style={[styles.innerRing, { borderColor: '#22D3EE' }]} />}
    {children || <Text style={styles.placeholder}>GV</Text>}
  </Animated.View>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.surface2, borderWidth: 5, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.9, shadowRadius: 13, elevation: 7, overflow: 'visible' },
  innerRing: { position: 'absolute', inset: 5, borderWidth: 2, borderRadius: 100 },
  effect: { position: 'absolute', top: -9, right: 1, fontSize: 16, zIndex: 2 },
  fire: { color: '#F97316' },
  placeholder: { color: colors.text, fontWeight: '900', fontSize: 20 },
});
