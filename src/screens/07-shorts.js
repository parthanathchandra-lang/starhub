// src/screens/07-shorts.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { getShortsFeed } from '../../backend/content';

export default function ShortsScreen({ onOpenItem, onNavigate }) {
  const [shorts, setShorts] = useState([]);

  useEffect(() => {
    getShortsFeed().then(setShorts).catch(() => setShorts([]));
  }, []);

  return (
    <View style={styles.container}>
      <TopBar title="Shorts" />
      <FlatList
        data={shorts}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onOpenItem?.(item)}>
            <Text style={styles.tag}>SHORT</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.sub}>Tap to watch • No login required</Text>
          </TouchableOpacity>
        )}
      />
      <BottomNav activeTab="shorts" onSelect={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  list: { padding: 16, gap: 14 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 24, padding: 20, minHeight: 160, justifyContent: 'space-between' },
  tag: { color: '#FF5C00', fontWeight: '700', fontSize: 12 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  sub: { color: '#FFFFFF', opacity: 0.7, fontSize: 13 },
});
