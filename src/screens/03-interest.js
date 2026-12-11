// src/screens/03-interest.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';

const TOPICS = ['Gaming', 'Music', 'Tech', 'Comedy', 'Sports', 'Education', 'Movies', '18+'];

export default function InterestScreen({ onContinue, onSkip }) {
  const [selected, setSelected] = useState([]);

  const toggle = (item) => {
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  return (
    <View style={styles.container}>
      <TopBar title="Pick Interests" rightLabel="Skip" onRightPress={onSkip} />
      <View style={styles.content}>
        <Text style={styles.hint}>Choose your favorites (or tap Skip for Trending).</Text>
        <View style={styles.grid}>
          {TOPICS.map((topic) => {
            const active = selected.includes(topic);
            return (
              <TouchableOpacity
                key={topic}
                onPress={() => toggle(topic)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={styles.chipText}>{topic}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity style={styles.cta} onPress={() => onContinue?.(selected)}>
          <Text style={styles.ctaText}>Continue ({selected.length})</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { flex: 1, padding: 20, justifyContent: 'space-between' },
  hint: { color: '#FFFFFF', opacity: 0.8, fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { backgroundColor: '#1A1A1C', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, minHeight: 44, justifyContent: 'center' },
  chipActive: { backgroundColor: '#FF5C00' },
  chipText: { color: '#FFFFFF', fontWeight: '600' },
  cta: { backgroundColor: '#FF5C00', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
