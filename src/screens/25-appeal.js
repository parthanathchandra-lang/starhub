import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';

export default function AppealScreen({ itemId = '', onBack }) {
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState('');

  const handleAppeal = () => {
    if (!reason.trim()) {
      setSubmitted('Please enter your appeal reason.');
      return;
    }
    setSubmitted(
      `Appeal submitted for ${itemId || 'content'}. Target review: ${SITE_CONFIG.rules.appealTargetHours}h.`
    );
  };

  return (
    <View style={styles.screen}>
      <TopBar title="Content Appeal" onBack={onBack} />
      <View style={styles.body}>
        <Text style={styles.sla}>
          Target Review Window: {SITE_CONFIG.rules.appealTargetHours} Hours
        </Text>
        <TextInput
          style={[styles.input, styles.area]}
          multiline
          value={reason}
          onChangeText={setReason}
          placeholder="Why should this moderation decision be reviewed?"
          placeholderTextColor="#888888"
        />
        {submitted ? <Text style={styles.msg}>{submitted}</Text> : null}
        <TouchableOpacity style={styles.btn} onPress={handleAppeal}>
          <Text style={styles.btnText}>Submit Appeal</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  body: { padding: 16 },
  sla: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, padding: 12 },
  area: { minHeight: 110, textAlignVertical: 'top' },
  msg: { color: '#80CBC4', fontSize: 13, marginTop: 12 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
