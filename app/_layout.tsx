import '../global.css';

import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { QueryProvider } from '@/src/providers/QueryProvider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, profile, initialized } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!initialized) return;

    SplashScreen.hideAsync();

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[1] === 'onboarding';

    if (!user && !inAuth) {
      router.replace('/(auth)/login');
      return;
    }

    if (user && inAuth && !inOnboarding) {
      if (profile && !profile.is_discoverable) {
        router.replace('/(auth)/onboarding');
      } else {
        router.replace('/(tabs)/discover');
      }
      return;
    }

    if (user && profile && !profile.is_discoverable && segments[0] === '(tabs)') {
      router.replace('/(auth)/onboarding');
    }
  }, [user, profile, initialized, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#1a1208' } }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="user/[id]" options={{ headerShown: true, headerStyle: { backgroundColor: '#1a1208' }, headerTintColor: '#ffecc7', title: 'Profil' }} />
      <Stack.Screen name="chat/[matchId]" options={{ headerShown: true, headerStyle: { backgroundColor: '#1a1208' }, headerTintColor: '#ffecc7', title: 'Czat' }} />
      <Stack.Screen name="setup" options={{ title: 'Konfiguracja' }} />
    </Stack>
  );
}

export default function RootLayout() {
  if (!isSupabaseConfigured) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="setup" />
        </Stack>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </QueryProvider>
    </GestureHandlerRootView>
  );
}
