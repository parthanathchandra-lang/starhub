import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { TopBar } from '../components/top-bar';
import { APP_LOCK, ROLES } from '../config/app-lock';
import { validateSubmission } from '../utils/submission-guard';

const ROLE_OPTIONS = [
  { key: ROLES.CREATOR, label: 'Creator (Video / Shorts / Image)' },
  { key: ROLES.DEV, label: 'Dev (Game / App Link)' },
  { key: ROLES.AFFILIATE, label: 'Affiliate / Site Link' },
  { key: ROLES.EMBED_OWNER, label: 'Official Embed Owner' },
];

const CATEGORY_CHOICES = ['Gaming', 'Tech', 'Education', 'Entertainment', 'Tools'];

export default function RoleSubmitScreen({ onBack, onPublished }) {
  const [role, setRole] = useState(ROLES.CREATOR);
  const [title, setTitle] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedCats, setSelectedCats] = useState(['Gaming']);
  const [ageTag, setAgeTag] = useState('All');
  const [hasRights, setHasRights] = useState(false);
  const [errors, setErrors] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const toggleCategory = (cat) => {
    setStatusMsg('');
    setSelectedCats((prev) => {
      if (prev.includes(cat)) {
        return prev.filter((item) => item !== cat);
      }
      if (prev.length >= APP_LOCK.MAX_CATEGORIES) {
        setErrors([`Maximum ${APP_LOCK.MAX_CATEGORIES} categories allowed.`]);
        return prev;
      }
      setErrors([]);
      return [...prev, cat];
    });
  };

  const handleSubmit = () => {
    setStatusMsg('');
    const result = validateSubmission({
      role,
      title,
      categories: selectedCats,
      ageTag,
      hasRights,
      externalUrl,
    });

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors([]);
    setStatusMsg(
      `Validated (${result.meta.ageTagActive}) under FREE_ONLY + NO_TRANSACTION + 18+ OFF.`
    );
    onPublished?.(result.meta);
  };

  const needsUrl =
    role === ROLES.DEV || role === ROLES.AFFILIATE || role === ROLES.EMBED_OWNER;

  return (
    <View style={styles.screen}>
      <TopBar title="Submit Content" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.lockBanner}>
          FREE_ONLY • NO_TRANSACTION • ZERO_TRACKING • 18+ OFF
        </Text>

        <Text style={styles.label}>Select Role</Text>
        <View style={styles.rowWrap}>
          {ROLE_OPTIONS.map((item) => {
            const active = role === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  setRole(item.key);
                  setErrors([]);
                  setStatusMsg('');
                }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter title"
          placeholderTextColor="#888888"
          value={title}
          onChangeText={setTitle}
        />

        {needsUrl ? (
          <>
            <Text style={styles.label}>Original URL / Embed Link</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              placeholderTextColor="#888888"
              value={externalUrl}
              onChangeText={setExternalUrl}
              autoCapitalize="none"
            />
          </>
        ) : null}

        <Text style={styles.label}>Categories (1–3 Required)</Text>
        <View style={styles.rowWrap}>
          {CATEGORY_CHOICES.map((cat) => {
            const active = selectedCats.includes(cat);
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => toggleCategory(cat)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Age Tag (18+ Currently Disabled)</Text>
        <View style={styles.rowWrap}>
          {['All', '13+', '18+'].map((tag) => {
            const disabled = tag === '18+' && !APP_LOCK.AGE_18_PLUS_ENABLED;
            const active = ageTag === tag && !disabled;
            return (
              <TouchableOpacity
                key={tag}
                disabled={disabled}
                style={[
                  styles.chip,
                  active && styles.chipActive,
                  disabled && styles.chipDisabled,
                ]}
                onPress={() => setAgeTag(tag)}
              >
                <Text style={[styles.chipText, disabled && styles.disabledText]}>
                  {tag === '18+' ? '18+ (OFF)' : tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => setHasRights((prev) => !prev)}
        >
          <View style={[styles.box, hasRights && styles.boxChecked]} />
          <Text style={styles.checkText}>
            I confirm ownership or valid rights (No stolen uploads / embeds).
          </Text>
        </TouchableOpacity>

        {errors.length > 0 ? (
          <View style={styles.errorBox}>
            {errors.map((err, idx) => (
              <Text key={idx} style={styles.errorText}>• {err}</Text>
            ))}
          </View>
        ) : null}

        {statusMsg ? <Text style={styles.okText}>{statusMsg}</Text> : null}

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitText}>Validate & Submit</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  content: { padding: 16, paddingBottom: 32 },
  lockBanner: {
    color: '#FF5C00',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 14,
  },
  label: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 12, marginBottom: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#1A1A1C',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#FF5C00' },
  chipDisabled: { opacity: 0.4 },
  chipText: { color: '#FFFFFF', fontSize: 13 },
  chipTextActive: { fontWeight: '700' },
  disabledText: { color: '#AAAAAA' },
  input: {
    backgroundColor: '#1A1A1C',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
    fontSize: 14,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FF5C00',
  },
  boxChecked: { backgroundColor: '#FF5C00' },
  checkText: { color: '#FFFFFF', fontSize: 13, flex: 1 },
  errorBox: {
    backgroundColor: '#2A1212',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  errorText: { color: '#FF8A80', fontSize: 13, marginBottom: 4 },
  okText: { color: '#80CBC4', fontSize: 13, marginTop: 12 },
  submitBtn: {
    backgroundColor: '#FF5C00',
    minHeight: 46,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
