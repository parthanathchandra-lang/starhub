import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';
import { supabase, SITE_CONFIG } from '../../backend/api';

const INITIAL_DRAFTS = [
  { id: 'item-1', title: 'Intro Clip', status: 'approved', ageTag: 'All', categories: ['Entertainment'] },
  { id: 'item-2', title: 'Tutorial Breakdown', status: 'draft', ageTag: '13+', categories: ['Education'] },
];

export default function CreatorStudioScreen({
  items = INITIAL_DRAFTS,
  onBack,
  onCreateNew,
}) {
  const [list, setList] = useState(items);
  const [notice, setNotice] = useState('');

  const handleDelete = async (id) => {
    let nextNotice = 'Item removed from studio list.';

    if (supabase) {
      try {
        const { error } = await supabase
          .from('contents')
          .delete()
          .eq('id', id);
        if (error) throw error;
      } catch {
        nextNotice = 'Supabase delete fail hua, local list se hataya gaya.';
      }
    }

    setList((prev) => prev.filter((item) => item.id !== id));
    setNotice(nextNotice);
  };

  return (
    <View style={styles.screen}>
      <TopBar
        title="Creator Studio"
        onBack={onBack}
        rightLabel="+ New"
        onRightPress={() => onCreateNew?.()}
      />

      <View style={styles.summaryBar}>
        <Text style={styles.summaryText}>
          Rules: {SITE_CONFIG.rules.minCategories}–{SITE_CONFIG.rules.maxCategories} Categories •
          Rights Required • Appeal {SITE_CONFIG.rules.appealTargetHours}h
        </Text>
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <FlatList
        data={list}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No studio items available.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.status}>{(item.status || 'draft').toUpperCase()}</Text>
            </View>
            <Text style={styles.meta}>
              {(item.categories || []).join(' • ')} • {item.ageTag || 'All'}
            </Text>
            <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id)}>
              <Text style={styles.delText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0A0B' },
  summaryBar: {
    backgroundColor: '#1A1A1C',
    margin: 16,
    marginBottom: 6,
    padding: 12,
    borderRadius: 12,
  },
  summaryText: { color: '#FF5C00', fontSize: 12, fontWeight: '600' },
  notice: { color: '#80CBC4', fontSize: 12, paddingHorizontal: 16, paddingTop: 4 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#1A1A1C',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', flex: 1 },
  status: { color: '#FF5C00', fontSize: 11, fontWeight: '700' },
  meta: { color: '#FFFFFF', opacity: 0.7, fontSize: 12, marginTop: 6 },
  delBtn: {
    alignSelf: 'flex-start',
    marginTop: 10,
    backgroundColor: '#2A1212',
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: 10,
    justifyContent: 'center',
  },
  delText: { color: '#FF8A80', fontSize: 12, fontWeight: '700' },
  empty: { color: '#FFFFFF', opacity: 0.7, textAlign: 'center', marginTop: 32 },
});
