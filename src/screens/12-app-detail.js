import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const FALLBACK_APP = {
  id: 'app-1',
  title: 'StarHub Web Discovery Portal',
  developer: 'StarHub Dev Team',
  category: 'Tools',
  ageTag: 'All',
  description: 'Free app/web link entry under FREE_ONLY + NO_TRANSACTION. External links open unmodified in WebFrame.',
  url: SITE_CONFIG.urls.primary,
};

export default function AppDetailScreen({ app = FALLBACK_APP, onBack, onOpenFrame }) {
  const ageTag = app?.ageTag || app?.age_tag || 'All';
  const blocked18 = ageTag === '18+' && !SITE_CONFIG.legal.age18Plus;

  return (
    <View style={styles.screen}>
      <TopBar title="App Details" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.badge}>FREE_ONLY • ZERO_TRACKING • {ageTag}</Text>
        <Text style={styles.title}>{app?.title || FALLBACK_APP.title}</Text>
        <Text style={styles.meta}>
          By {app?.developer || FALLBACK_APP.developer} • {app?.category || 'Tools'}
        </Text>
        <Text style={styles.desc}>{app?.description || FALLBACK_APP.description}</Text>

        {blocked18 ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>18+ content is currently DISABLED in app.</Text>
          </View>
        ) : (
          <ExternalLinkCard
            title={app?.title || FALLBACK_APP.title}
            roleLabel={`Dev App • ${ageTag}`}
            url={app?.url || FALLBACK_APP.url}
            onOpenFrame={onOpenFrame}
          />
        )}

        {onBack ? (
          <TouchableOpacity style={styles.btn} onPress={onBack}>
            <Text style={styles.btnText}>Back to Apps</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  badge: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '700', marginBottom: 6 },
  meta: { color: '#FFFFFF', opacity: 0.7, fontSize: 13, marginBottom: 14 },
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
