import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { useAuth } from '@/src/contexts/AuthContext';
import { requestAndUpdateLocation } from '@/src/hooks/useLocation';
import {
  getAvatarPreviewStyle,
  isRemoteAvatarUri,
  pickAvatarImage,
  uploadAvatarImage,
} from '@/src/lib/avatar';
import { getAvatarUrl } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';

export default function OnboardingScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(
    getAvatarUrl(profile?.avatar_path, profile?.updated_at)
  );
  const [loading, setLoading] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(
    getAvatarUrl(profile?.avatar_path, profile?.updated_at)
      ? { type: 'success', message: 'Zdjęcie profilowe jest ustawione.' }
      : null
  );

  const pickImage = async () => {
    setPickingImage(true);
    setAvatarFeedback(null);

    try {
      const uri = await pickAvatarImage();
      if (uri) {
        setAvatarUri(uri);
        setAvatarFeedback({ type: 'success', message: 'Zdjęcie dodane — podgląd poniżej.' });
      }
    } catch (e) {
      setAvatarFeedback({
        type: 'error',
        message: e instanceof Error ? e.message : 'Nie udało się dodać zdjęcia.',
      });
    } finally {
      setPickingImage(false);
    }
  };

  const uploadAvatar = async (): Promise<string | null> => {
    try {
      if (!avatarUri || !user) {
        return profile?.avatar_path ?? null;
      }

      if (isRemoteAvatarUri(avatarUri)) {
        return profile?.avatar_path ?? null;
      }

      return await uploadAvatarImage(user.id, avatarUri);
    } catch (e) {
      throw new Error(
        e instanceof Error ? e.message : 'Nie udało się wysłać zdjęcia na serwer.'
      );
    }
  };

  const handleComplete = async () => {
    if (!user) return;

    if (!avatarUri) {
      Alert.alert('Zdjęcie wymagane', 'Dodaj zdjęcie profilowe, aby kontynuować.');
      return;
    }

    setLoading(true);
    try {
      const locationResult = await requestAndUpdateLocation();
      if (!locationResult.success) {
        Alert.alert(
          'Lokalizacja wymagana',
          locationResult.error ?? 'Włącz lokalizację, aby korzystać z BeerMate.',
          [
            { text: 'Ustawienia', onPress: () => Linking.openSettings() },
            { text: 'OK' },
          ]
        );
        setLoading(false);
        return;
      }

      let avatarPath: string | null;
      try {
        avatarPath = await uploadAvatar();
      } catch (e) {
        const message =
          e instanceof Error ? e.message : 'Nie udało się wysłać zdjęcia na serwer.';
        setAvatarFeedback({ type: 'error', message });
        Alert.alert('Błąd zdjęcia', message);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          bio: bio.trim(),
          avatar_path: avatarPath,
        })
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      router.replace('/(tabs)/discover');
    } catch (e) {
      Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się ukończyć onboardingu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-night-900 px-6 py-12">
      <Text className="text-3xl font-bold text-beer-400 mb-2">Twój profil</Text>
      <Text className="text-beer-300 mb-8">
        Zdjęcie, bio i lokalizacja są wymagane, aby inni mogli Cię znaleźć.
      </Text>

      <View className="items-center mb-6">
        {pickingImage ? (
          <View className="w-32 h-32 rounded-full bg-night-700 items-center justify-center mb-4">
            <ActivityIndicator size="large" color="#f5b84a" />
          </View>
        ) : avatarUri ? (
          <Image
            source={{ uri: avatarUri }}
            style={getAvatarPreviewStyle(128)}
            className="mb-4"
            contentFit="cover"
            cachePolicy="none"
            onLoad={() =>
              setAvatarFeedback({ type: 'success', message: 'Zdjęcie dodane — podgląd poniżej.' })
            }
            onError={() =>
              setAvatarFeedback({
                type: 'error',
                message: 'Zdjęcie zostało wybrane, ale nie udało się go wyświetlić. Spróbuj ponownie.',
              })
            }
          />
        ) : (
          <View className="w-32 h-32 rounded-full bg-night-700 items-center justify-center mb-4">
            <Text className="text-5xl">🍺</Text>
          </View>
        )}
        <Button
          title={pickingImage ? 'Przetwarzanie…' : 'Wybierz zdjęcie'}
          onPress={pickImage}
          variant="secondary"
          loading={pickingImage}
          disabled={pickingImage}
        />
        {avatarFeedback ? (
          <Text
            className={`text-center mt-3 px-2 ${
              avatarFeedback.type === 'success' ? 'text-beer-400' : 'text-red-400'
            }`}
          >
            {avatarFeedback.message}
          </Text>
        ) : null}
      </View>

      <Input
        label="Bio"
        value={bio}
        onChangeText={setBio}
        placeholder="Lubię IPA i długie rozmowy przy barze..."
        multiline
      />

      <View className="bg-night-800 rounded-2xl p-4 mb-6 border border-beer-800/30">
        <Text className="text-beer-200">
          BeerMate używa lokalizacji wyłącznie do pokazywania osób w Twojej okolicy. Nie
          udostępniamy dokładnego adresu — tylko przybliżoną odległość.
        </Text>
      </View>

      <Button title="Włącz lokalizację i zacznij" onPress={handleComplete} loading={loading} />
    </ScrollView>
  );
}
