// src/screens/05-home.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { getHomeFeed } from '../../backend/content';

export default function HomeScreen({ onOpenItem, onNavigate }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    getHomeFeed().then(setItems).catch(() => setItems([]));
  }, []);

  return (
    <View style={styles.container}>
      <TopBar title="STARHUB" />
      <FlatList
        data={items}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onOpenItem?.(item)}>
            <Text style={styles.badge}>{(item.type || 'video').toUpperCase()} • {item.age_tag || 'All'}</Text>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.meta}>{item.category || 'General'} • {item.views || 'New'}</Text>
          </TouchableOpacity>
        )}
      />
      <BottomNav activeTab="home" onSelect={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 24, padding: 16, gap: 6 },
  badge: { color: '#FF5C00', fontSize: 12, fontWeight: '700' },
  cardTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  meta: { color: '#FFFFFF', opacity: 0.7, fontSize: 13 },
});
