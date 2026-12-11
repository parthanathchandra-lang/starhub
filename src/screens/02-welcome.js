// src/screens/02-welcome.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function WelcomeScreen({ onGetStarted, onLogin, onSkip }) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onSkip} style={styles.skip}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>
      <View style={styles.body}>
        <Text style={styles.title}>All Your Media & Discovery in One Circle</Text>
        <Text style={styles.desc}>Browse and watch freely. Sign in only when you want to post, interact, or earn.</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.primary} onPress={onGetStarted}>
          <Text style={styles.primaryText}>Get Started</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondary} onPress={onLogin}>
          <Text style={styles.secondaryText}>Log In</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B', padding: 24, justifyContent: 'space-between' },
  skip: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  skipText: { color: '#FFFFFF', opacity: 0.8, fontSize: 14 },
  body: { gap: 12 },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  desc: { color: '#FFFFFF', opacity: 0.75, fontSize: 15, lineHeight: 22 },
  actions: { gap: 12 },
  primary: { backgroundColor: '#FF5C00', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondary: { backgroundColor: '#1A1A1C', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  secondaryText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
