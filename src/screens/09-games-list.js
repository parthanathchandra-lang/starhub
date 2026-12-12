import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const STARTER_GAMES = [
  {
    id: 'game-1',
    title: 'StarHub Arcade Runner',
    category: 'Gaming',
    ageTag: 'All',
    url: SITE_CONFIG.urls.cfUnlimited,
    roleLabel: 'Dev / Web Game',
  },
  {
    id: 'game-2',
    title: 'Community Mini-Arena',
    category: 'Gaming',
    ageTag: '13+',
    url: SITE_CONFIG.urls.primary,
    roleLabel: 'Official Web Hub',
  },
];

export default function GamesListScreen({
  games = STARTER_GAMES,
  onNavigate,
  onOpenFrame,
  onSelectGame,
}) {
  const [selectedAge, setSelectedAge] = useState('13+');
  const [query, setQuery] = useState('');

  const ageFilters = useMemo(() => {
    const base = ['All', '13+'];
    return SITE_CONFIG.legal.age18Plus ? [...base, '18+'] : base;
  }, []);

  const visibleGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => {
      const tag = g.ageTag || g.age_tag || 'All';
      if (tag === '18+' && !SITE_CONFIG.legal.age18Plus) return false;

      if (selectedAge === 'All' && tag !== 'All') return false;
      if (selectedAge === '13+' && tag === '18+') return false;

      if (q) {
        const titleMatch = (g.title || '').toLowerCase().includes(q);
        const catMatch = (g.category || '').toLowerCase().includes(q);
        if (!titleMatch && !catMatch) return false;
      }
      return true;
    });
  }, [games, selectedAge, query]);

  return (
    <View style={styles.screen}>
      <TopBar
        title="Games"
        rightLabel="Submit"
        onRightPress={() => onNavigate?.('role-submit')}
      />

      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search games or categories..."
          placeholderTextColor="#888888"
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <View style={styles.filterRow}>
        {ageFilters.map((tag) => {
          const active = selectedAge === tag;
          return (
            <TouchableOpacity
              key={tag}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => setSelectedAge(tag)}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{tag}</Text>
            </TouchableOpacity>
          );
        })}
        <Text style={styles.lockTag}>
          FREE_ONLY • {SITE_CONFIG.legal.age18Plus ? '18+ ON' : '18+ OFF'}
        </Text>
      </View>

      <FlatList
        data={visibleGames}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matching games under current filters.</Text>
        }
        renderItem={({ item }) => {
          const tag = item.ageTag || item.age_tag || 'All';
          return (
            <View style={styles.itemWrap}>
              <ExternalLinkCard
                title={item.title}
                roleLabel={`${item.roleLabel || 'Dev / Game'} • ${tag}`}
                url={item.url}
                onOpenFrame={onOpenFrame}
              />
              {onSelectGame ? (
                <TouchableOpacity
                  style={styles.detailLink}
                  onPress={() => onSelectGame(item)}
                >
                  <Text style={styles.detailLinkText}>View Game Details</Text>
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
  searchInput: {
    backgroundColor: '#1A1A1C',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 42,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  pill: {
    backgroundColor: '#1A1A1C',
    paddingHorizontal: 14,
    minHeight: 36,
    borderRadius: 12,
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: '#FF5C00' },
  pillText: { color: '#FFFFFF', fontSize: 13 },
  pillTextActive: { fontWeight: '700' },
  lockTag: { color: '#FF5C00', fontSize: 11, fontWeight: '700', marginLeft: 'auto' },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  itemWrap: { marginBottom: 4 },
  detailLink: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  detailLinkText: { color: '#FF5C00', fontSize: 12, fontWeight: '600' },
  emptyText: {
    color: '#FFFFFF',
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 32,
    fontSize: 14,
  },
});
