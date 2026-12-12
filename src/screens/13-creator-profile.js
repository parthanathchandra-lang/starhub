import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { SITE_CONFIG } from '../../backend/api';

const DEFAULT_CREATOR = {
  handle: '@starhub_creator',
  name: 'StarHub Verified Creator',
  role: 'Creator',
  uploads: [
    { id: 'u-1', title: 'Creator Walkthrough #1', categories: ['Entertainment'], ageTag: 'All' },
    { id: 'u-2', title: 'Dev & Tech Notes #2', categories: ['Tech', 'Tools'], ageTag: '13+' },
  ],
};

export default function CreatorProfileScreen({
  creator = DEFAULT_CREATOR,
  onBack,
  onNavigate,
  onOpenStudio,
}) {
  const safeUploads = (creator?.uploads || []).filter((item) => {
    const tag = item.ageTag || item.age_tag || 'All';
    return !(tag === '18+' && !SITE_CONFIG.legal.age18Plus);
  });

  return (
    <View style={styles.screen}>
      <TopBar
        title="Creator Profile"
        onBack={onBack}
        rightLabel="Studio"
        onRightPress={() => (onOpenStudio ? onOpenStudio() : onNavigate?.('role-submit'))}
      />

      <View style={styles.headerCard}>
        <Text style={styles.name}>{creator?.name || DEFAULT_CREATOR.name}</Text>
        <Text style={styles.handle}>
          {creator?.handle || DEFAULT_CREATOR.handle} • {creator?.role || 'Creator'}
        </Text>
        <Text style={styles.lockNote}>
          FREE_ONLY • Tipping/Payouts {SITE_CONFIG.locks.noTransaction ? 'DISABLED' : 'ENABLED'}
        </Text>
      </View>

      <FlatList
        data={safeUploads}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No public uploads yet.</Text>}
        renderItem={({ item }) => {
          const cats = (item.categories || []).slice(0, SITE_CONFIG.rules.maxCategories);
          return (
            <View style={styles.card}>
              <Text style={styles.cat}>{cats.join(' • ') || 'General'}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.age}>{item.ageTag || item.age_tag || 'All'}</Text>
            </View>
          );
        }}
      />

      <TouchableOpacity
        style={styles.submitCta}
        onPress={() => onNavigate?.('role-submit')}
      >
        <Text style={styles.submitText}>Submit New Content (1–3 Cats + Rights)</Text>
      </TouchableOpacity>

      <BottomNav activeTab="profile" onSelect={(tab) => onNavigate?.(tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  headerCard: {
    backgroundColor: '#1A1A1C',
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 16,
  },
  name: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  handle: { color: '#FFFFFF', opacity: 0.7, fontSize: 13, marginTop: 4 },
  lockNote: { color: '#FF5C00', fontSize: 11, fontWeight: '700', marginTop: 8 },
  list: { paddingHorizontal: 16, paddingBottom: 16 },
  card: {
    backgroundColor: '#1A1A1C',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cat: { color: '#FF5C00', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  cardTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  age: { color: '#FFFFFF', opacity: 0.65, fontSize: 12, marginTop: 6 },
  submitCta: {
    backgroundColor: '#FF5C00',
    marginHorizontal: 16,
    marginBottom: 10,
    minHeight: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  empty: { color: '#FFFFFF', opacity: 0.7, textAlign: 'center', marginTop: 24 },
});
