import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { formatLockSummary } from '../../backend/helpers';

export default function ProfileScreen({ user = { name: 'Guest / Member', handle: '@starhub_user' }, onNavigate }) {
  return (
    <View style={styles.screen}>
      <TopBar title="Profile" rightLabel="Settings" onRightPress={() => onNavigate?.('21-settings')} />
      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.name}>{user?.name || 'Member'}</Text>
          <Text style={styles.handle}>{user?.handle || '@starhub_user'}</Text>
          <Text style={styles.lock}>{formatLockSummary()}</Text>
        </View>

        <TouchableOpacity style={styles.rowBtn} onPress={() => onNavigate?.('13-creator-profile')}>
          <Text style={styles.rowText}>Open Creator Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.rowBtn} onPress={() => onNavigate?.('14-creator-studio')}>
          <Text style={styles.rowText}>Open Creator Studio</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.rowBtn} onPress={() => onNavigate?.('22-legal-hub')}>
          <Text style={styles.rowText}>Legal, Privacy & Grievance Hub</Text>
        </TouchableOpacity>
      </View>
      <BottomNav activeTab="profile" onSelect={(tab) => onNavigate?.(tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 16, padding: 16 },
  name: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  handle: { color: '#FFFFFF', opacity: 0.7, fontSize: 13, marginTop: 4 },
  lock: { color: '#FF5C00', fontSize: 11, fontWeight: '700', marginTop: 10 },
  rowBtn: { backgroundColor: '#1A1A1C', borderRadius: 14, padding: 14, minHeight: 46, justifyContent: 'center' },
  rowText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
