import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const OFFICIAL_EMBEDS = [
  {
    id: 'emb-1',
    title: 'Official Web Showcase Embed',
    roleLabel: 'Official Embed',
    url: SITE_CONFIG.urls.cfUnlimited,
  },
];

export default function EmbedsHubScreen({ onBack, onOpenFrame }) {
  return (
    <View style={styles.screen}>
      <TopBar title="Official Embeds" onBack={onBack} />
      <Text style={styles.note}>
        Third-party players & native ads remain unmodified under Safe Harbour.
      </Text>
      <FlatList
        data={OFFICIAL_EMBEDS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ExternalLinkCard
            title={item.title}
            roleLabel={item.roleLabel}
            url={item.url}
            onOpenFrame={onOpenFrame}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  note: { color: '#FF5C00', fontSize: 12, fontWeight: '600', paddingHorizontal: 16, paddingTop: 10 },
  list: { padding: 16, paddingBottom: 32 },
});
