import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { ReviewList } from '@/src/components/ReviewList';
import { useAuth } from '@/src/contexts/AuthContext';
import { requestAndUpdateLocation } from '@/src/hooks/useLocation';
import { useReviews } from '@/src/hooks/useReviews';
import { getAvatarUrl } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';

export default function ProfileScreen() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { data: reviews, isLoading: reviewsLoading } = useReviews(user?.id ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [radius, setRadius] = useState(String(profile?.search_radius_km ?? 10));
  const [saving, setSaving] = useState(false);

  const avatarUrl = getAvatarUrl(profile?.avatar_path);

  const saveProfile = async () => {
    if (!user) return;

    const radiusNum = parseInt(radius, 10);
    if (isNaN(radiusNum) || radiusNum < 5 || radiusNum > 50) {
      Alert.alert('Błąd', 'Promień musi być między 5 a 50 km.');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ bio: bio.trim(), search_radius_km: radiusNum })
      .eq('id', user.id);
    setSaving(false);

    if (error) {
      Alert.alert('Błąd', error.message);
      return;
    }

    await refreshProfile();
    Alert.alert('Zapisano', 'Profil został zaktualizowany.');
  };

  const refreshLocation = async () => {
    const result = await requestAndUpdateLocation();
    if (result.success) {
      await refreshProfile();
      Alert.alert('OK', 'Lokalizacja zaktualizowana.');
    } else {
      Alert.alert('Błąd', result.error);
    }
  };

  const changeAvatar = async () => {
    if (!user) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    try {
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      const path = `${user.id}/avatar.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id);
      await refreshProfile();
    } catch (e) {
      Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się zmienić zdjęcia.');
    }
  };

  return (
    <ScrollView className="flex-1 bg-night-900 px-6 py-6">
      <View className="items-center mb-6">
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} className="w-28 h-28 rounded-full mb-3" />
        ) : (
          <View className="w-28 h-28 rounded-full bg-night-700 items-center justify-center mb-3">
            <Text className="text-5xl">🍺</Text>
          </View>
        )}
        <Text className="text-2xl font-bold text-beer-50">{profile?.display_name}</Text>
        <Button title="Zmień zdjęcie" onPress={changeAvatar} variant="ghost" />
      </View>

      <Input label="Bio" value={bio} onChangeText={setBio} multiline />
      <Input
        label="Promień wyszukiwania (km)"
        value={radius}
        onChangeText={setRadius}
        keyboardType="number-pad"
      />

      <Button title="Zapisz profil" onPress={saveProfile} loading={saving} />
      <View className="h-3" />
      <Button title="Odśwież lokalizację" onPress={refreshLocation} variant="secondary" />
      <View className="h-3" />
      <Button title="Wyloguj się" onPress={signOut} variant="danger" />

      <Text className="text-beer-100 font-bold text-xl mt-8 mb-4">Twoje opinie</Text>
      <ReviewList reviews={reviews} isLoading={reviewsLoading} />
    </ScrollView>
  );
}
