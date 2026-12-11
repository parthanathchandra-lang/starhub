// src/screens/04-login.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';

export default function LoginScreen({ onBack, onGoogleLogin, onEmailLogin, onForgotOtp }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <View style={styles.container}>
      <TopBar title="Sign In" onBack={onBack} />
      <View style={styles.form}>
        <Text style={styles.title}>Welcome to StarHub</Text>
        <Text style={styles.sub}>Sign in for uploading, likes, comments, and creator tools.</Text>
        <TextInput
          placeholder="Email address"
          placeholderTextColor="#888"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          autoCapitalize="none"
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          style={styles.input}
          secureTextEntry
        />
        <TouchableOpacity style={styles.primary} onPress={() => onEmailLogin?.({ email, password })}>
          <Text style={styles.primaryText}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.google} onPress={onGoogleLogin}>
          <Text style={styles.googleText}>Continue with Google</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkBtn} onPress={onForgotOtp}>
          <Text style={styles.linkText}>Forgot Password / OTP Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  form: { padding: 20, gap: 12 },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '700' },
  sub: { color: '#FFFFFF', opacity: 0.7, fontSize: 14, marginBottom: 8 },
  input: { backgroundColor: '#1A1A1C', color: '#FFFFFF', borderRadius: 12, paddingHorizontal: 14, minHeight: 44 },
  primary: { backgroundColor: '#FF5C00', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  google: { backgroundColor: '#1A1A1C', minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  googleText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  linkBtn: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  linkText: { color: '#FF5C00', fontSize: 14 },
});
