import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function ExternalLinkCard({
  title,
  roleLabel = 'External Source',
  url,
  onOpenFrame,
}) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.badge}>{roleLabel}</Text>
        <Text style={styles.noAlter}>Player / Ads Unmodified</Text>
      </View>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      <Text style={styles.url} numberOfLines={1}>{url}</Text>
      <TouchableOpacity
        style={styles.btn}
        onPress={() =>
          onOpenFrame?.({
            url,
            label: title,
            disclosure: `${roleLabel} — External content (unmodified by StarHub)`,
          })
        }
      >
        <Text style={styles.btnText}>Open in WebFrame</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A1C',
    borderRadius: 16,
    padding: 14,
    marginVertical: 8,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  badge: { color: '#FF5C00', fontSize: 12, fontWeight: '700' },
  noAlter: { color: '#FFFFFF', opacity: 0.65, fontSize: 11 },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  url: { color: '#FFFFFF', opacity: 0.6, fontSize: 12, marginBottom: 12 },
  btn: {
    backgroundColor: '#0A0A0B',
    borderWidth: 1,
    borderColor: '#FF5C00',
    minHeight: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: { color: '#FF5C00', fontWeight: '700', fontSize: 14 },
});
