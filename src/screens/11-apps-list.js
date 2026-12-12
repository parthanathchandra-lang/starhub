import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const STARTER_APPS = [
  {
    id: 'app-1',
    title: 'StarHub Web Discovery Portal',
    category: 'Tools',
    ageTag: 'All',
    url: SITE_CONFIG.urls.primary,
    roleLabel: 'Official App / Web',
  },
  {
    id: 'app-2',
    title: 'Rights & Safe-Harbour Reference',
    category: 'Education',
    ageTag: '13+',
    url: SITE_CONFIG.urls.firebaseRights,
    roleLabel: 'Dev / Resource',
  },
];

export default function AppsListScreen({
  apps = STARTER_APPS,
  onNavigate,
  onOpenFrame,
  onSelectApp,
}) {
  const [query, setQuery] = useState('');

  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      const tag = app.ageTag || app.age_tag || 'All';
      if (tag === '18+' && !SITE_CONFIG.legal.age18Plus) return false;
      if (!q) return true;
      return (
        (app.title || '').toLowerCase().includes(q) ||
        (app.category || '').toLowerCase().includes(q)
      );
    });
  }, [apps, query]);

  return (
    <View style={styles.screen}>
      <TopBar
        title="Apps"
        rightLabel="Submit"
        onRightPress={() => onNavigate?.('role-submit')}
      />
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.input}
          placeholder="Search apps or tools..."
          placeholderTextColor="#888888"
          value={query}
          onChangeText={setQuery}
        />
      </View>
      <Text style={styles.banner}>FREE_ONLY • NO_TRANSACTION • 18+ OFF</Text>

      <FlatList
        data={visibleApps}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No apps match your search.</Text>}
        renderItem={({ item }) => {
          const tag = item.ageTag || item.age_tag || 'All';
          return (
            <View style={styles.cardWrap}>
              <ExternalLinkCard
                title={item.title}
                roleLabel={`${item.roleLabel || 'Dev App'} • ${tag}`}
                url={item.url}
                onOpenFrame={onOpenFrame}
              />
              {onSelectApp ? (
                <TouchableOpacity style={styles.linkBtn} onPress={() => onSelectApp(item)}>
                  <Text style={styles.linkText}>View App Details</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }}
      />
      <BottomNav activeTab="games" onSelect={(tab) => onNavigate?.(tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  searchWrap: { paddingHorizontal: 16, paddingTop: 10 },
  input: {
    backgroundColor: '#1A1A1C',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 42,
    fontSize: 14,
  },
  banner: {
    color: '#FF5C00',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  list: { padding: 16, paddingBottom: 24 },
  cardWrap: { marginBottom: 4 },
  linkBtn: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 4 },
  linkText: { color: '#FF5C00', fontSize: 12, fontWeight: '600' },
  empty: { color: '#FFFFFF', opacity: 0.7, textAlign: 'center', marginTop: 32 },
});
