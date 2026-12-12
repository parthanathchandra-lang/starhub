import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const FALLBACK_IMAGE = {
  id: 'img-1',
  title: 'StarHub Visual Showcase #1',
  categories: ['Entertainment', 'Tools'],
  ageTag: 'All',
  caption: 'Creator visual upload under FREE_ONLY and rights confirmation.',
  url: SITE_CONFIG.urls.cfUnlimited,
};

export default function ImagesDetailScreen({ item = FALLBACK_IMAGE, onBack, onOpenFrame }) {
  const ageTag = item?.ageTag || item?.age_tag || 'All';
  const blocked18 = ageTag === '18+' && !SITE_CONFIG.legal.age18Plus;
  const cats = (item?.categories || []).slice(0, SITE_CONFIG.rules.maxCategories);

  return (
    <View style={styles.screen}>
      <TopBar title="Image Detail" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.cat}>{cats.join(' • ') || 'General'} • {ageTag}</Text>
        <Text style={styles.title}>{item?.title || FALLBACK_IMAGE.title}</Text>
        <Text style={styles.desc}>{item?.caption || FALLBACK_IMAGE.caption}</Text>

        {blocked18 ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>18+ content is currently DISABLED in app.</Text>
          </View>
        ) : item?.url ? (
          <ExternalLinkCard
            title={item?.title || FALLBACK_IMAGE.title}
            roleLabel={`Image Source • ${ageTag}`}
            url={item.url}
            onOpenFrame={onOpenFrame}
          />
        ) : null}

        {onBack ? (
          <TouchableOpacity style={styles.btn} onPress={onBack}>
            <Text style={styles.btnText}>Back to Images</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  cat: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 21, fontWeight: '700', marginBottom: 8 },
  desc: { color: '#FFFFFF', opacity: 0.85, fontSize: 14, lineHeight: 20, marginBottom: 16 },
  warnBox: { backgroundColor: '#2A1212', borderRadius: 12, padding: 14, marginBottom: 14 },
  warnText: { color: '#FF8A80', fontSize: 13, fontWeight: '600' },
  btn: {
    backgroundColor: '#1A1A1C',
    minHeight: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});
