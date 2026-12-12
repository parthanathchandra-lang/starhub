import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { CIRCLE_ENDPOINTS, pingEndpoint } from '../../backend/api';

const NODES = [
  { key: 'primaryWeb', label: 'Vercel Primary', url: CIRCLE_ENDPOINTS.primaryWeb },
  { key: 'cfUnlimited', label: 'Cloudflare Edge', url: CIRCLE_ENDPOINTS.cfUnlimited },
  { key: 'firebaseRights', label: 'Firebase Rights', url: CIRCLE_ENDPOINTS.firebaseRights },
  { key: 'surgeBackup', label: 'Surge Backup', url: CIRCLE_ENDPOINTS.surgeBackup },
  { key: 'renderApi', label: 'Render API (Last)', url: CIRCLE_ENDPOINTS.renderApi },
];

export default function StatusCircleScreen({ onBack }) {
  const [statuses, setStatuses] = useState({});

  const runCheck = async () => {
    const next = {};
    for (const node of NODES) {
      next[node.key] = (await pingEndpoint(node.url)) ? 'ONLINE' : 'CHECK / SLEEP';
    }
    setStatuses(next);
  };

  useEffect(() => {
    runCheck();
  }, []);

  return (
    <View style={styles.screen}>
      <TopBar title="Circle Endpoint Status" onBack={onBack} rightLabel="Ping" onRightPress={runCheck} />
      <View style={styles.body}>
        {NODES.map((node) => (
          <View key={node.key} style={styles.card}>
            <Text style={styles.label}>{node.label}</Text>
            <Text style={styles.url}>{node.url}</Text>
            <Text style={styles.st}>{statuses[node.key] || 'CHECKING...'}</Text>
          </View>
        ))}
        <TouchableOpacity style={styles.btn} onPress={runCheck}>
          <Text style={styles.btnText}>Re-check Endpoints</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  body: { padding: 16, gap: 10 },
  card: { backgroundColor: '#1A1A1C', borderRadius: 14, padding: 12 },
  label: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  url: { color: '#FFFFFF', opacity: 0.6, fontSize: 12, marginTop: 2 },
  st: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginTop: 6 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
