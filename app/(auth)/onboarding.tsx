import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { useAuth } from '@/src/contexts/AuthContext';
import { requestAndUpdateLocation } from '@/src/hooks/useLocation';
import { getAvatarUrl } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';

export default function OnboardingScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(getAvatarUrl(profile?.avatar_path));
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarUri || !user || avatarUri.startsWith('http')) {
      return profile?.avatar_path ?? null;
    }

    const response = await fetch(avatarUri);
    const blob = await response.blob();
    const path = `${user.id}/avatar.jpg`;

    const { error } = await supabase.storage.from('avatars').upload(path, blob, {
      upsert: true,
      contentType: 'image/jpeg',
    });

    if (error) throw error;
    return path;
  };

  const handleComplete = async () => {
    if (!user) return;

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

      const avatarPath = await uploadAvatar();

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
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} className="w-32 h-32 rounded-full mb-4" />
        ) : (
          <View className="w-32 h-32 rounded-full bg-night-700 items-center justify-center mb-4">
            <Text className="text-5xl">🍺</Text>
          </View>
        )}
        <Button title="Wybierz zdjęcie" onPress={pickImage} variant="secondary" />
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
