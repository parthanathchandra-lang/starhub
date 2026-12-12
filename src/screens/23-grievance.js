import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';

export default function GrievanceScreen({ onBack }) {
  const [urlOrId, setUrlOrId] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState('');

  const handleSubmit = () => {
    if (!details.trim()) {
      setSubmitted('Please describe the grievance before submitting.');
      return;
    }
    setSubmitted(
      `Logged for grievance@starhub.com • Target resolution: ${SITE_CONFIG.rules.grievanceSlaHours}h.`
    );
  };

  return (
    <View style={styles.screen}>
      <TopBar title="Grievance Redressal" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sla}>
          IT Rules 2021 • Email: grievance@starhub.com • SLA: {SITE_CONFIG.rules.grievanceSlaHours}h
        </Text>

        <Text style={styles.label}>Content Link / Item ID (Optional)</Text>
        <TextInput
          style={styles.input}
          value={urlOrId}
          onChangeText={setUrlOrId}
          placeholder="https://... or item id"
          placeholderTextColor="#888888"
        />

        <Text style={styles.label}>Grievance Details</Text>
        <TextInput
          style={[styles.input, styles.area]}
          multiline
          value={details}
          onChangeText={setDetails}
          placeholder="Describe issue clearly"
          placeholderTextColor="#888888"
        />

        {submitted ? <Text style={styles.msg}>{submitted}</Text> : null}

        <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
          <Text style={styles.btnText}>Submit Grievance</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  sla: { color: '#FF5C00', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  label: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, padding: 12, minHeight: 44 },
  area: { minHeight: 96, textAlignVertical: 'top' },
  msg: { color: '#80CBC4', fontSize: 13, marginTop: 12 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
