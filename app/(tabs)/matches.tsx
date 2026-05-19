import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { useMatches } from '@/src/hooks/useMatches';
import { formatMessageTime, getAvatarUrl } from '@/src/lib/utils';

export default function MatchesScreen() {
  const { data: matches, isLoading, refetch, isRefetching } = useMatches();

  if (isLoading) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center">
        <ActivityIndicator color="#f97c07" size="large" />
      </View>
    );
  }

  if (!matches?.length) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center px-8">
        <Text className="text-5xl mb-4">💬</Text>
        <Text className="text-beer-100 text-xl font-bold text-center mb-2">Brak matchów</Text>
        <Text className="text-beer-400 text-center">
          Przesuwaj karty w prawo — gdy oboje polubicie się, pojawi się tutaj czat.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-night-900"
      data={matches}
      keyExtractor={(item) => item.id}
      refreshing={isRefetching}
      onRefresh={refetch}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => {
        const avatarUrl = getAvatarUrl(item.other_user.avatar_path);

        return (
          <Pressable
            onPress={() => router.push(`/chat/${item.id}`)}
            className="flex-row items-center bg-night-800 rounded-2xl p-4 mb-3 border border-beer-900/20 active:opacity-80"
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} className="w-14 h-14 rounded-full mr-4" />
            ) : (
              <View className="w-14 h-14 rounded-full bg-night-700 items-center justify-center mr-4">
                <Text className="text-2xl">🍺</Text>
              </View>
            )}
            <View className="flex-1">
              <Text className="text-beer-50 font-bold text-lg">{item.other_user.display_name}</Text>
              <Text className="text-beer-400 mt-1" numberOfLines={1}>
                {item.last_message?.body ?? 'Napisz pierwszą wiadomość!'}
              </Text>
            </View>
            {item.last_message ? (
              <Text className="text-beer-600 text-xs">
                {formatMessageTime(item.last_message.created_at)}
              </Text>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}
