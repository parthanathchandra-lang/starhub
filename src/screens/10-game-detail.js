import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import ExternalLinkCard from '../components/external-link-card';
import { SITE_CONFIG } from '../../backend/api';

const FALLBACK_GAME = {
  id: 'game-1',
  title: 'StarHub Arcade Runner',
  developer: 'StarHub Community Dev',
  category: 'Gaming',
  ageTag: 'All',
  description: 'Free web/game discovery entry. External players and in-game terms remain unmodified by StarHub.',
  url: SITE_CONFIG.urls.cfUnlimited,
};

export default function GameDetailScreen({ game = FALLBACK_GAME, onBack, onOpenFrame }) {
  const ageTag = game?.ageTag || game?.age_tag || 'All';
  const blocked18 = ageTag === '18+' && !SITE_CONFIG.legal.age18Plus;

  return (
    <View style={styles.screen}>
      <TopBar title="Game Details" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.badge}>
          FREE_ONLY • NO_TRANSACTION • {ageTag}
        </Text>
        <Text style={styles.title}>{game?.title || FALLBACK_GAME.title}</Text>
        <Text style={styles.sub}>
          Dev: {game?.developer || FALLBACK_GAME.developer} • {game?.category || 'Gaming'}
        </Text>
        <Text style={styles.desc}>{game?.description || FALLBACK_GAME.description}</Text>

        {blocked18 ? (
          <View style={styles.blockedBox}>
            <Text style={styles.blockedText}>18+ content is currently DISABLED in app.</Text>
          </View>
        ) : (
          <ExternalLinkCard
            title={game?.title || FALLBACK_GAME.title}
            roleLabel={`Dev Game • ${ageTag}`}
            url={game?.url || FALLBACK_GAME.url}
            onOpenFrame={onOpenFrame}
          />
        )}

        {onBack ? (
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>Back to Games</Text>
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
  sub: { color: '#FFFFFF', opacity: 0.7, fontSize: 13, marginBottom: 14 },
  desc: { color: '#FFFFFF', opacity: 0.85, fontSize: 14, lineHeight: 20, marginBottom: 16 },
  blockedBox: { backgroundColor: '#2A1212', borderRadius: 12, padding: 14, marginBottom: 14 },
  blockedText: { color: '#FF8A80', fontSize: 13, fontWeight: '600' },
  backBtn: {
    backgroundColor: '#1A1A1C',
    minHeight: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  backText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});
