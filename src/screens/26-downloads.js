import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { getAvailableDownloads } from '../../backend/downloads';

export default function DownloadsScreen({ onBack, onOpenFrame }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    getAvailableDownloads({ include18Plus: false }).then((list) => {
      if (active) setItems(list);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <TopBar title="Free Downloads" onBack={onBack} />
      <Text style={styles.banner}>FREE_ONLY • NO_TRANSACTION • 18+ OFF</Text>
      <FlatList
        data={items}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>No free downloadable items available right now.</Text>
        }
        renderItem={({ item }) => (
          <ExternalLinkCard
            title={item.title || 'Downloadable Item'}
            roleLabel={`Free Download • ${item.age_tag || 'All'}`}
            url={item.downloadUrl}
            onOpenFrame={onOpenFrame}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  banner: { color: '#FF5C00', fontSize: 11, fontWeight: '700', paddingHorizontal: 16, paddingTop: 10 },
  list: { padding: 16, paddingBottom: 32 },
  empty: { color: '#FFFFFF', opacity: 0.7, textAlign: 'center', marginTop: 32 },
});
