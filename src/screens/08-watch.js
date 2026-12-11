// src/screens/08-watch.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import WebFrame from '../components/web-frame';

export default function WatchScreen({ item, onBack, onReport }) {
  if (!item) {
    return (
      <View style={styles.container}>
        <TopBar title="Watch" onBack={onBack} />
        <View style={styles.center}>
          <Text style={styles.title}>No item selected</Text>
        </View>
      </View>
    );
  }

  if (item.source_type === 'official_embed' && item.embed_url) {
    return (
      <WebFrame
        url={item.embed_url}
        label={item.title || 'Official Embed'}
        disclosure="Official source / embed — native player & terms apply."
        onClose={onBack}
      />
    );
  }

  return (
    <View style={styles.container}>
      <TopBar title="Watch" onBack={onBack} rightLabel="Report" onRightPress={() => onReport?.(item)} />
      <View style={styles.playerBox}>
        <Text style={styles.playerText}>Player Ready: {item.title}</Text>
        <Text style={styles.playerSub}>Age: {item.age_tag || 'All'} • Category: {item.category || 'General'}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>Views: {item.views || 'New'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  playerBox: { height: 220, backgroundColor: '#1A1A1C', justifyContent: 'center', alignItems: 'center', padding: 16 },
  playerText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  playerSub: { color: '#FF5C00', fontSize: 13, marginTop: 6 },
  info: { padding: 16, gap: 6 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  meta: { color: '#FFFFFF', opacity: 0.7, fontSize: 14 },
});
