import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { ReviewForm } from '@/src/components/ReviewForm';
import { ReviewList } from '@/src/components/ReviewList';
import { useHasMatch, useReviews } from '@/src/hooks/useReviews';
import { calculateAge, getAvatarUrl } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';
import { useQuery } from '@tanstack/react-query';
import type { Profile } from '@/src/types/database';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as Profile;
    },
  });

  const { data: reviews, isLoading: reviewsLoading } = useReviews(id ?? '');
  const { data: hasMatch } = useHasMatch(id ?? '');

  if (isLoading) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center">
        <ActivityIndicator color="#f97c07" size="large" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center">
        <Text className="text-beer-400">Nie znaleziono profilu.</Text>
      </View>
    );
  }

  const avatarUrl = getAvatarUrl(profile.avatar_path);
  const age = calculateAge(profile.birth_date);

  return (
    <ScrollView className="flex-1 bg-night-900 px-6 py-6">
      <View className="items-center mb-6">
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} className="w-32 h-32 rounded-full mb-4" />
        ) : (
          <View className="w-32 h-32 rounded-full bg-night-700 items-center justify-center mb-4">
            <Text className="text-6xl">🍺</Text>
          </View>
        )}
        <Text className="text-3xl font-bold text-beer-50">
          {profile.display_name}, {age}
        </Text>
        {profile.bio ? (
          <Text className="text-beer-300 text-center mt-3 text-base">{profile.bio}</Text>
        ) : null}
      </View>

      <Text className="text-beer-100 font-bold text-xl mb-4">Opinie</Text>
      <ReviewList reviews={reviews} isLoading={reviewsLoading} />

      {hasMatch ? <ReviewForm revieweeId={id!} /> : null}
    </ScrollView>
  );
}
