// src/screens/01-splash.js
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function SplashScreen({ onFinish, version = 'v1.0.0' }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, 1500);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>STARHUB</Text>
      <Text style={styles.sub}>Watch • Play • Create • Earn</Text>
      <Text style={styles.meta}>{version} • StarHub</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B', justifyContent: 'center', alignItems: 'center', padding: 24 },
  logo: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', letterSpacing: 2 },
  sub: { color: '#FF5C00', fontSize: 14, fontWeight: '600', marginTop: 8 },
  meta: { color: '#FFFFFF', opacity: 0.6, fontSize: 12, position: 'absolute', bottom: 32 },
});
