import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';
import { formatLockSummary } from '../../backend/helpers';

export default function SettingsScreen({ onBack, onNavigate }) {
  const rows = [
    { label: 'Mode & Privacy Lock', value: formatLockSummary() },
    { label: 'Transactions / Tipping', value: SITE_CONFIG.locks.noTransaction ? 'DISABLED (NO_TRANSACTION)' : 'ENABLED' },
    { label: '18+ Content Mode', value: SITE_CONFIG.legal.age18Plus ? 'ENABLED' : 'DISABLED (18+ OFF)' },
    { label: 'Cookies / Ad Tracking', value: 'Zero Cookies • Zero Tracking' },
    { label: 'Account Deletion Grace', value: '30-Day Grace Period' },
  ];

  return (
    <View style={styles.screen}>
      <TopBar title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {rows.map((r) => (
          <View key={r.label} style={styles.card}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={styles.val}>{r.value}</Text>
          </View>
        ))}

        <TouchableOpacity style={styles.btn} onPress={() => onNavigate?.('22-legal-hub')}>
          <Text style={styles.btnText}>View All Legal Policies</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 14, padding: 14 },
  label: { color: '#FFFFFF', opacity: 0.7, fontSize: 12 },
  val: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 4 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
