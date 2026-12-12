import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';
import { getLockStatus } from '../../backend/helpers';

export default function AboutLocksScreen({ onBack }) {
  const locks = getLockStatus();
  const items = [
    ['FREE_ONLY', String(locks.freeOnly)],
    ['NO_TRANSACTION', String(locks.noTransaction)],
    ['NO_TRACKING', String(locks.noTracking)],
    ['ZERO_COOKIES', String(locks.noCookie)],
    ['AGE_18_PLUS', String(locks.age18Plus)],
    ['CATEGORIES_MIN_MAX', `${SITE_CONFIG.rules.minCategories}–${SITE_CONFIG.rules.maxCategories}`],
    ['APPEAL_TARGET', `${SITE_CONFIG.rules.appealTargetHours}h`],
    ['GRIEVANCE_SLA', `${SITE_CONFIG.rules.grievanceSlaHours}h`],
  ];

  return (
    <View style={styles.screen}>
      <TopBar title="App Lock Spec" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {items.map(([k, v]) => (
          <View key={k} style={styles.row}>
            <Text style={styles.k}>{k}</Text>
            <Text style={styles.v}>{v}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  row: {
    backgroundColor: '#1A1A1C',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  k: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  v: { color: '#FF5C00', fontSize: 13, fontWeight: '700' },
});
