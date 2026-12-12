import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const AFFILIATE_LINKS = [
  {
    id: 'aff-1',
    title: 'StarHub Primary Discovery Partner',
    roleLabel: 'Affiliate / External Site',
    url: SITE_CONFIG.urls.primary,
  },
  {
    id: 'aff-2',
    title: 'Edge Mirror Hub',
    roleLabel: 'External Mirror',
    url: SITE_CONFIG.urls.cfUnlimited,
  },
];

export default function AffiliateHubScreen({ onBack, onOpenFrame }) {
  return (
    <View style={styles.screen}>
      <TopBar title="Affiliate & External Links" onBack={onBack} />
      <Text style={styles.note}>
        External links open in WebFrame unmodified. NO_TRANSACTION is active.
      </Text>
      <FlatList
        data={AFFILIATE_LINKS}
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
