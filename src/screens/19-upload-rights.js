import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';

export default function UploadRightsScreen({ onBack, onConfirmRights }) {
  const [checked, setChecked] = useState(false);
  const [err, setErr] = useState('');

  const handleConfirm = () => {
    if (!checked) {
      setErr('Rights confirmation checkbox is mandatory before upload.');
      return;
    }
    setErr('');
    onConfirmRights?.({ copyright_agree: true });
  };

  return (
    <View style={styles.screen}>
      <TopBar title="Rights & DMCA Check" onBack={onBack} />
      <View style={styles.body}>
        <Text style={styles.heading}>Ownership & Safe-Harbour Declaration</Text>
        <Text style={styles.text}>
          Confirm you own the content or hold valid rights/embed permission. Stolen uploads or altered third-party embeds are removed under DMCA / takedown rules.
        </Text>
        <Text style={styles.sla}>
          Appeal Review Target: {SITE_CONFIG.rules.appealTargetHours}h • Grievance SLA: {SITE_CONFIG.rules.grievanceSlaHours}h
        </Text>

        <TouchableOpacity style={styles.checkRow} onPress={() => setChecked((p) => !p)}>
          <View style={[styles.box, checked && styles.boxOn]} />
          <Text style={styles.checkText}>I confirm I have rights to publish this item.</Text>
        </TouchableOpacity>

        {err ? <Text style={styles.err}>{err}</Text> : null}

        <TouchableOpacity style={styles.btn} onPress={handleConfirm}>
          <Text style={styles.btnText}>Confirm Rights</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  body: { padding: 16 },
  heading: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  text: { color: '#FFFFFF', opacity: 0.8, fontSize: 14, lineHeight: 20, marginBottom: 10 },
  sla: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 16 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#FF5C00' },
  boxOn: { backgroundColor: '#FF5C00' },
  checkText: { color: '#FFFFFF', fontSize: 13, flex: 1 },
  err: { color: '#FF8A80', fontSize: 13, marginBottom: 10 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
