import { Image } from 'expo-image';
import { ActivityIndicator, Text, View } from 'react-native';

import { getAvatarUrl } from '@/src/lib/utils';
import type { Review } from '@/src/types/database';

type ReviewListProps = {
  reviews: Review[] | undefined;
  isLoading?: boolean;
};

function StarRow({ rating }: { rating: number }) {
  return (
    <Text className="text-beer-400">
      {'★'.repeat(rating)}
      {'☆'.repeat(5 - rating)}
    </Text>
  );
}

export function ReviewList({ reviews, isLoading }: ReviewListProps) {
  if (isLoading) {
    return <ActivityIndicator color="#f97c07" className="my-6" />;
  }

  if (!reviews?.length) {
    return (
      <View className="bg-night-800 rounded-2xl p-6 items-center">
        <Text className="text-beer-400 text-center">Brak opinii — bądź pierwszy po matchu!</Text>
      </View>
    );
  }

  const avg =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <View>
      <View className="flex-row items-center mb-4">
        <Text className="text-3xl font-bold text-beer-400 mr-2">{avg.toFixed(1)}</Text>
        <View>
          <StarRow rating={Math.round(avg)} />
          <Text className="text-beer-500 text-sm">{reviews.length} opinii</Text>
        </View>
      </View>

      {reviews.map((review) => {
        const reviewer = review.reviewer as { display_name: string; avatar_path: string | null } | undefined;
        const avatarUrl = getAvatarUrl(reviewer?.avatar_path);

        return (
          <View
            key={review.id}
            className="bg-night-800 rounded-2xl p-4 mb-3 border border-beer-900/30"
          >
            <View className="flex-row items-center mb-2">
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} className="w-8 h-8 rounded-full mr-2" />
              ) : (
                <View className="w-8 h-8 rounded-full bg-night-700 items-center justify-center mr-2">
                  <Text>🍺</Text>
                </View>
              )}
              <Text className="text-beer-100 font-semibold flex-1">
                {reviewer?.display_name ?? 'Użytkownik'}
              </Text>
              <StarRow rating={review.rating} />
            </View>
            {review.comment ? (
              <Text className="text-beer-300">{review.comment}</Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
