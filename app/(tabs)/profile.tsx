import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { ReviewList } from '@/src/components/ReviewList';
import { useAuth } from '@/src/contexts/AuthContext';
import { requestAndUpdateLocation } from '@/src/hooks/useLocation';
import { useReviews } from '@/src/hooks/useReviews';
import {
  getAvatarPreviewStyle,
  getSignedAvatarUrl,
  persistAvatarPath,
  pickAvatarImage,
  uploadAvatarImage,
} from '@/src/lib/avatar';
import { getAvatarUrl } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';

const AVATAR_SIZE = 112;

export default function ProfileScreen() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { data: reviews, isLoading: reviewsLoading } = useReviews(user?.id ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [radius, setRadius] = useState(String(profile?.search_radius_km ?? 10));
  const [saving, setSaving] = useState(false);
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
  const [changingAvatar, setChangingAvatar] = useState(false);
  const [resolvedAvatarUri, setResolvedAvatarUri] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const remoteAvatarUrl = getAvatarUrl(profile?.avatar_path, profile?.updated_at);
  const avatarUrl = localAvatarUri ?? resolvedAvatarUri ?? remoteAvatarUrl;

  useEffect(() => {
    setResolvedAvatarUri(remoteAvatarUrl);
    setAvatarLoadFailed(false);
  }, [remoteAvatarUrl]);

  useFocusEffect(
    useCallback(() => {
      void refreshProfile();
    }, [refreshProfile])
  );

  const handleAvatarError = async () => {
    if (!profile?.avatar_path || localAvatarUri) return;

    const signed = await getSignedAvatarUrl(profile.avatar_path, profile.updated_at);
    if (signed && signed !== resolvedAvatarUri) {
      setResolvedAvatarUri(signed);
      return;
    }

    setAvatarLoadFailed(true);
  };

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

    const uri = await pickAvatarImage();
    if (!uri) return;

    setLocalAvatarUri(uri);
    setChangingAvatar(true);

    try {
      const path = await uploadAvatarImage(user.id, uri);
      await persistAvatarPath(user.id, path);
      await refreshProfile();
      setLocalAvatarUri(null);
      Alert.alert('Zapisano', 'Zdjęcie profilowe zostało zaktualizowane.');
    } catch (e) {
      setLocalAvatarUri(null);
      Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się zmienić zdjęcia.');
    } finally {
      setChangingAvatar(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-night-900 px-6 py-6">
      <View className="items-center mb-6">
        {changingAvatar ? (
          <View
            style={getAvatarPreviewStyle(AVATAR_SIZE)}
            className="bg-night-700 items-center justify-center mb-3"
          >
            <ActivityIndicator size="large" color="#f5b84a" />
          </View>
        ) : avatarUrl && !avatarLoadFailed ? (
          <Image
            key={avatarUrl}
            source={{ uri: avatarUrl }}
            style={getAvatarPreviewStyle(AVATAR_SIZE)}
            className="mb-3"
            contentFit="cover"
            recyclingKey={avatarUrl}
            onError={() => {
              void handleAvatarError();
            }}
          />
        ) : (
          <View
            style={getAvatarPreviewStyle(AVATAR_SIZE)}
            className="bg-night-700 items-center justify-center mb-3"
          >
            <Text className="text-5xl">🍺</Text>
          </View>
        )}
        <Text className="text-2xl font-bold text-beer-50">{profile?.display_name}</Text>
        <Button
          title="Zmień zdjęcie"
          onPress={changeAvatar}
          variant="ghost"
          loading={changingAvatar}
          disabled={changingAvatar}
        />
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
