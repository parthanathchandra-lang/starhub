// src/screens/06-search.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { BottomNav } from '../components/bottom-nav';
import { searchContent } from '../../backend/content';

export default function SearchScreen({ onOpenItem, onOpenWebQuery, onNavigate }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const runSearch = async (text) => {
    setQuery(text);
    const res = await searchContent(text);
    setResults(res.inApp || []);
  };

  return (
    <View style={styles.container}>
      <TopBar title="Search" />
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Search StarHub & web discovery..."
          placeholderTextColor="#888"
          value={query}
          onChangeText={runSearch}
          style={styles.input}
        />
        {query.trim().length > 0 ? (
          <TouchableOpacity
            style={styles.webBtn}
            onPress={() =>
              onOpenWebQuery?.(
                `https://starhubigdb.pages.dev/?q=${encodeURIComponent(query.trim())}`,
                `Search: ${query.trim()}`
              )
            }
          >
            <Text style={styles.webBtnText}>Open in Frame</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={results}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => onOpenItem?.(item)}>
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.rowSub}>{item.category || 'Content'}</Text>
          </TouchableOpacity>
        )}
      />
      <BottomNav activeTab="search" onSelect={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  searchBox: { padding: 16, gap: 10 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, paddingHorizontal: 14, minHeight: 44 },
  webBtn: { backgroundColor: '#FF5C00', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  webBtnText: { color: '#FFFFFF', fontWeight: '700' },
  list: { paddingHorizontal: 16, gap: 10 },
  row: { backgroundColor: '#1A1A1C', borderRadius: 16, padding: 14 },
  rowTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  rowSub: { color: '#FFFFFF', opacity: 0.65, fontSize: 12, marginTop: 4 },
});
