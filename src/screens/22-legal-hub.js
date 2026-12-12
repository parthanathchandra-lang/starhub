import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { getLegalRoutes } from '../../backend/helpers';

const DOCS = [
  { key: 'privacy', title: 'Privacy Policy (Zero Cookies / DPDP)' },
  { key: 'terms', title: 'Terms of Service & Role Boundaries' },
  { key: 'dmca', title: 'Copyright & DMCA Policy' },
  { key: 'refund', title: 'Refund & Donation Policy (NO_TRANSACTION)' },
  { key: 'community', title: 'Community Guidelines (18+ OFF)' },
  { key: 'grievance', title: 'Grievance Officer (IT Rules 2021 • 72h)' },
];

export default function LegalHubScreen({ onBack, onOpenFrame }) {
  const routes = getLegalRoutes();

  return (
    <View style={styles.screen}>
      <TopBar title="Legal Hub" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {DOCS.map((doc) => (
          <TouchableOpacity
            key={doc.key}
            style={styles.card}
            onPress={() =>
              onOpenFrame?.({
                url: routes[doc.key],
                label: doc.title,
                disclosure: 'StarHub Official Legal Document',
              })
            }
          >
            <Text style={styles.title}>{doc.title}</Text>
            <Text style={styles.link}>{routes[doc.key]}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 14, padding: 14 },
  title: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  link: { color: '#FF5C00', fontSize: 12, marginTop: 4 },
});
