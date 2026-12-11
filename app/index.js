import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';

import SplashScreen from '../src/screens/01-splash';
import WelcomeScreen from '../src/screens/02-welcome';
import InterestScreen from '../src/screens/03-interest';
import LoginScreen from '../src/screens/04-login';
import ForgotOtpScreen from '../src/screens/37-forgot-otp';
import HomeScreen from '../src/screens/05-home';
import SearchScreen from '../src/screens/06-search';
import ShortsScreen from '../src/screens/07-shorts';
import WatchScreen from '../src/screens/08-watch';
import WebFrame from '../src/components/web-frame';

export default function AppEntry() {
  const [route, setRoute] = useState('splash');
  const [selectedItem, setSelectedItem] = useState(null);
  const [webFrameState, setWebFrameState] = useState(null);

  const handleNav = (tabKey) => {
    setWebFrameState(null);
    if (tabKey === 'home') setRoute('home');
    else if (tabKey === 'search') setRoute('search');
    else if (tabKey === 'shorts') setRoute('shorts');
    else if (tabKey === 'games') {
      setWebFrameState({
        url: 'https://starhubigdb.pages.dev',
        label: 'StarHub Games & Discovery',
        disclosure: 'Official discovery frame — third-party terms & players apply.',
      });
    } else if (tabKey === 'profile') {
      setRoute('login');
    }
  };

  const openWatch = (item) => {
    setSelectedItem(item);
    setRoute('watch');
  };

  const openWebQuery = (url, label) => {
    setWebFrameState({
      url,
      label,
      disclosure: 'External discovery frame — no re-login required; site terms apply.',
    });
  };

  if (webFrameState) {
    return (
      <View style={styles.root}>
        <WebFrame
          url={webFrameState.url}
          label={webFrameState.label}
          disclosure={webFrameState.disclosure}
          onClose={() => setWebFrameState(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {route === 'splash' && (
        <SplashScreen
          version="v1.0.0"
          onFinish={() => setRoute('welcome')}
        />
      )}

      {route === 'welcome' && (
        <WelcomeScreen
          onGetStarted={() => setRoute('interest')}
          onLogin={() => setRoute('login')}
          onSkip={() => setRoute('home')}
        />
      )}

      {route === 'interest' && (
        <InterestScreen
          onContinue={() => setRoute('home')}
          onSkip={() => setRoute('home')}
        />
      )}

      {route === 'login' && (
        <LoginScreen
          onBack={() => setRoute('home')}
          onGoogleLogin={() => setRoute('home')}
          onEmailLogin={() => setRoute('home')}
          onForgotOtp={() => setRoute('forgot-otp')}
        />
      )}

      {route === 'forgot-otp' && (
        <ForgotOtpScreen
          onBack={() => setRoute('login')}
          onResetComplete={() => setRoute('login')}
        />
      )}

      {route === 'home' && (
        <HomeScreen
          onOpenItem={openWatch}
          onNavigate={handleNav}
        />
      )}

      {route === 'search' && (
        <SearchScreen
          onOpenItem={openWatch}
          onOpenWebQuery={openWebQuery}
          onNavigate={handleNav}
        />
      )}

      {route === 'shorts' && (
        <ShortsScreen
          onOpenItem={openWatch}
          onNavigate={handleNav}
        />
      )}

      {route === 'watch' && (
        <WatchScreen
          item={selectedItem}
          onBack={() => setRoute('home')}
          onReport={() => setRoute('home')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
});
