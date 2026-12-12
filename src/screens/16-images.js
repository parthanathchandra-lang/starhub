import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { SITE_CONFIG } from '../../backend/api';

const STARTER_IMAGES = [
  {
    id: 'img-1',
    title: 'StarHub Visual Showcase #1',
    categories: ['Entertainment', 'Tools'],
    ageTag: 'All',
    url: SITE_CONFIG.urls.cfUnlimited,
  },
  {
    id: 'img-2',
    title: 'Creator Art Drop #2',
    categories: ['Gaming'],
    ageTag: '13+',
    url: SITE_CONFIG.urls.primary,
  },
];

function normalizeCategories(item) {
  const list = Array.isArray(item?.categories)
    ? item.categories
    : item?.category
      ? [item.category]
      : ['General'];

  return list.slice(0, SITE_CONFIG.rules.maxCategories);
}

export default function ImagesScreen({
  items = STARTER_IMAGES,
  onNavigate,
  onOpenFrame,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const safeItems = useMemo(() => {
    return (items || []).filter((item) => {
      const tag = item?.ageTag || item?.age_tag || 'All';
      return !(tag === '18+' && !SITE_CONFIG.legal.age18Plus);
    });
  }, [items]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    safeItems.forEach((item) => {
      normalizeCategories(item).forEach((c) => set.add(c));
    });
    return Array.from(set);
  }, [safeItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return safeItems;
    return safeItems.filter((item) => normalizeCategories(item).includes(selectedCategory));
  }, [safeItems, selectedCategory]);

  return (
    <View style={styles.screen}>
      <TopBar
        title="Images"
        rightLabel="Submit"
        onRightPress={() => onNavigate?.('role-submit')}
      />

      <View style={styles.catRow}>
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No images in this category.</Text>
        }
        renderItem={({ item }) => {
          const tag = item.ageTag || item.age_tag || 'All';
          const cats = normalizeCategories(item);
          return (
            <TouchableOpacity
              style={styles.card}
              disabled={!item.url || !onOpenFrame}
              onPress={() =>
                item.url &&
                onOpenFrame?.({
                  url: item.url,
                  label: item.title,
                  disclosure: `Image Source • ${tag} • Unmodified by StarHub`,
                })
              }
            >
              <View style={styles.metaRow}>
                <Text style={styles.cat}>{cats.join(' • ')}</Text>
                <Text style={styles.age}>{tag}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
            </TouchableOpacity>
          );
        }}
      />

      <BottomNav activeTab="home" onSelect={(tab) => onNavigate?.(tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  chip: {
    backgroundColor: '#1A1A1C',
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: 10,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#FF5C00' },
  chipText: { color: '#FFFFFF', fontSize: 12 },
  chipTextActive: { fontWeight: '700' },
  list: { padding: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#1A1A1C',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cat: { color: '#FF5C00', fontSize: 12, fontWeight: '700' },
  age: { color: '#FFFFFF', opacity: 0.7, fontSize: 12 },
  title: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  emptyText: {
    color: '#FFFFFF',
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 32,
    fontSize: 14,
  },
});
