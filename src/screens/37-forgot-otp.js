import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { TopBar } from '../components/top-bar';

export default function ForgotOtpScreen({ onBack, onResetComplete }) {
  const [step, setStep] = useState('request'); // 'request' | 'verify'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSendCode = () => {
    if (!email.trim() || !email.includes('@')) {
      setStatusMsg('Enter a valid email address.');
      return;
    }
    setStatusMsg('Verification code sent. Valid for 3 minutes.');
    setStep('verify');
  };

  const handleVerifyAndReset = () => {
    if (otp.trim().length !== 6) {
      setStatusMsg('Enter the 6-digit verification code.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setStatusMsg('New password must be at least 6 characters.');
      return;
    }
    setStatusMsg('Password reset complete. You can now sign in.');
    onResetComplete?.();
  };

  return (
    <View style={styles.container}>
      <TopBar title="Forgot Password / OTP" onBack={onBack} />
      <View style={styles.body}>
        <Text style={styles.title}>
          {step === 'request' ? 'Recover Your Account' : 'Verify Code & Reset'}
        </Text>
        <Text style={styles.sub}>
          {step === 'request'
            ? 'Enter your registered email to receive a one-time reset code.'
            : `Code sent to ${email}. Enter code and set a new password.`}
        </Text>

        {step === 'request' ? (
          <>
            <TextInput
              placeholder="Email address"
              placeholderTextColor="#888888"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendCode}>
              <Text style={styles.primaryText}>Send Reset Code</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TextInput
              placeholder="6-digit OTP code"
              placeholderTextColor="#888888"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.input}
            />
            <TextInput
              placeholder="New password (min 6 chars)"
              placeholderTextColor="#888888"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              style={styles.input}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyAndReset}>
              <Text style={styles.primaryText}>Verify & Reset Password</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setStep('request')}>
              <Text style={styles.secondaryText}>Change Email / Resend</Text>
            </TouchableOpacity>
          </>
        )}

        {statusMsg ? <Text style={styles.status}>{statusMsg}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0B' },
  body: { padding: 20, gap: 12 },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  sub: { color: '#FFFFFF', opacity: 0.72, fontSize: 14, lineHeight: 20, marginBottom: 6 },
  input: {
    backgroundColor: '#1A1A1C',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  primaryBtn: {
    backgroundColor: '#FF5C00',
    minHeight: 44,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    backgroundColor: '#1A1A1C',
    minHeight: 44,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  status: { color: '#FF5C00', fontSize: 13, marginTop: 8 },
});
