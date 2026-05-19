import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { calculateAge, formatDistance, getAvatarUrl } from '@/src/lib/utils';
import type { DiscoverCandidate } from '@/src/types/database';

type SwipeCardProps = {
  candidate: DiscoverCandidate;
};

export function SwipeCard({ candidate }: SwipeCardProps) {
  const avatarUrl = getAvatarUrl(candidate.avatar_path);
  const age = calculateAge(candidate.birth_date);

  return (
    <View className="flex-1 rounded-3xl overflow-hidden bg-night-800 border border-beer-800/30">
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} className="w-full h-[65%]" contentFit="cover" />
      ) : (
        <View className="w-full h-[65%] bg-night-700 items-center justify-center">
          <Text className="text-6xl">🍺</Text>
        </View>
      )}

      <View className="flex-1 p-5 justify-between">
        <View>
          <View className="flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-beer-50">
              {candidate.display_name}, {age}
            </Text>
            <Pressable
              onPress={() => router.push(`/user/${candidate.id}`)}
              className="bg-night-700 rounded-full w-10 h-10 items-center justify-center"
            >
              <Text className="text-beer-400 text-lg font-bold">i</Text>
            </Pressable>
          </View>
          <Text className="text-beer-300 mt-1">
            {formatDistance(candidate.distance_m)}
            {candidate.review_count > 0
              ? ` · ★ ${Number(candidate.avg_rating).toFixed(1)} (${candidate.review_count})`
              : ' · brak opinii'}
          </Text>
          {candidate.bio ? (
            <Text className="text-beer-200 mt-3 text-base" numberOfLines={3}>
              {candidate.bio}
            </Text>
          ) : null}
        </View>
        <Text className="text-beer-600 text-sm text-center">
          Przesuń w prawo = piwo, w lewo = pass
        </Text>
      </View>
    </View>
  );
}
