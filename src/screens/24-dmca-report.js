import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';

export default function DmcaReportScreen({ onBack }) {
  const [workUrl, setWorkUrl] = useState('');
  const [claimText, setClaimText] = useState('');
  const [status, setStatus] = useState('');

  const handleReport = () => {
    if (!workUrl.trim() || !claimText.trim()) {
      setStatus('Provide original work reference and claim details.');
      return;
    }
    setStatus('DMCA / Copyright notice prepared for dmca@starhub.com.');
  };

  return (
    <View style={styles.screen}>
      <TopBar title="DMCA / Copyright" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.info}>Agent Contact: dmca@starhub.com</Text>

        <Text style={styles.label}>Original Work / Alleged Infringing URL</Text>
        <TextInput
          style={styles.input}
          value={workUrl}
          onChangeText={setWorkUrl}
          placeholder="https://..."
          placeholderTextColor="#888888"
        />

        <Text style={styles.label}>Ownership Proof / Counter-Notice Details</Text>
        <TextInput
          style={[styles.input, styles.area]}
          multiline
          value={claimText}
          onChangeText={setClaimText}
          placeholder="Explain rights claim or counter-notice"
          placeholderTextColor="#888888"
        />

        {status ? <Text style={styles.msg}>{status}</Text> : null}

        <TouchableOpacity style={styles.btn} onPress={handleReport}>
          <Text style={styles.btnText}>Send Notice</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  info: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  label: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, padding: 12, minHeight: 44 },
  area: { minHeight: 96, textAlignVertical: 'top' },
  msg: { color: '#80CBC4', fontSize: 13, marginTop: 12 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
