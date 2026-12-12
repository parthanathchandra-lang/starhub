import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { SITE_CONFIG } from '../../backend/api';
import { validateUpload } from '../../backend/helpers';

export default function UploadMetaScreen({ initialMeta = {}, onBack, onNext }) {
  const [title, setTitle] = useState(initialMeta.title || '');
  const [categoriesText, setCategoriesText] = useState(
    (initialMeta.categories || ['Gaming']).join(', ')
  );
  const [ageTag, setAgeTag] = useState(initialMeta.ageTag || 'All');
  const [error, setError] = useState('');

  const handleContinue = () => {
    const result = validateUpload({
      title,
      categories: categoriesText.split(','),
      ageTag,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    onNext?.(result.data);
  };

  return (
    <View style={styles.screen}>
      <TopBar title="Upload Metadata" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Content title"
          placeholderTextColor="#888888"
        />

        <Text style={styles.label}>
          Categories ({SITE_CONFIG.rules.minCategories}–{SITE_CONFIG.rules.maxCategories}, comma separated)
        </Text>
        <TextInput
          style={styles.input}
          value={categoriesText}
          onChangeText={setCategoriesText}
          placeholder="Gaming, Tech"
          placeholderTextColor="#888888"
        />

        <Text style={styles.label}>Age Tag ({SITE_CONFIG.legal.age18Plus ? '18+ ON' : '18+ OFF'})</Text>
        <View style={styles.row}>
          {['All', '13+', '18+'].map((tag) => {
            const disabled = tag === '18+' && !SITE_CONFIG.legal.age18Plus;
            const active = ageTag === tag && !disabled;
            return (
              <TouchableOpacity
                key={tag}
                disabled={disabled}
                style={[styles.chip, active && styles.active, disabled && styles.disabled]}
                onPress={() => setAgeTag(tag)}
              >
                <Text style={styles.chipText}>{disabled ? '18+ (OFF)' : tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {error ? <Text style={styles.err}>{error}</Text> : null}

        <TouchableOpacity style={styles.btn} onPress={handleContinue}>
          <Text style={styles.btnText}>Save Metadata</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  label: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, padding: 12, minHeight: 44 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chip: { backgroundColor: '#1A1A1C', paddingHorizontal: 14, minHeight: 38, borderRadius: 10, justifyContent: 'center' },
  active: { backgroundColor: '#FF5C00' },
  disabled: { opacity: 0.4 },
  chipText: { color: '#FFFFFF', fontSize: 13 },
  err: { color: '#FF8A80', fontSize: 13, marginTop: 12 },
  btn: { backgroundColor: '#FF5C00', minHeight: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 18 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
