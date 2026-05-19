import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';

import { SwipeCard } from '@/src/components/SwipeCard';
import { Button } from '@/src/components/ui/Button';
import { useDiscoverCandidates, useRecordSwipe } from '@/src/hooks/useDiscover';
import type { DiscoverCandidate } from '@/src/types/database';

export default function DiscoverScreen() {
  const { data: candidates, isLoading, refetch, isRefetching } = useDiscoverCandidates();
  const recordSwipe = useRecordSwipe();
  const swiperRef = useRef<Swiper<DiscoverCandidate>>(null);
  const [cardIndex, setCardIndex] = useState(0);

  const handleSwipe = useCallback(
    async (candidate: DiscoverCandidate, liked: boolean) => {
      try {
        const result = await recordSwipe.mutateAsync({
          swipedId: candidate.id,
          liked,
        });

        if (result.matched && result.match_id) {
          Alert.alert(
            'Masz match! 🍻',
            `Ty i ${candidate.display_name} chcecie piwo razem!`,
            [
              { text: 'Później', style: 'cancel' },
              {
                text: 'Napisz',
                onPress: () => router.push(`/chat/${result.match_id}`),
              },
            ]
          );
        }
      } catch (e) {
        Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się zapisać swipe.');
      }
    },
    [recordSwipe]
  );

  if (isLoading) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center">
        <Text className="text-beer-400">Szukam piwoszy w okolicy...</Text>
      </View>
    );
  }

  if (!candidates?.length) {
    return (
      <View className="flex-1 bg-night-900 items-center justify-center px-8">
        <Text className="text-5xl mb-4">🍺</Text>
        <Text className="text-beer-100 text-xl font-bold text-center mb-2">
          Brak osób w okolicy
        </Text>
        <Text className="text-beer-400 text-center mb-6">
          Zwiększ promień wyszukiwania w profilu lub sprawdź później.
        </Text>
        <Button title="Odśwież" onPress={() => refetch()} loading={isRefetching} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-night-900 px-4 pt-2 pb-4">
      <Swiper
        ref={swiperRef}
        cards={candidates}
        cardIndex={cardIndex}
        onSwiped={(index) => setCardIndex(index + 1)}
        onSwipedLeft={(index) => handleSwipe(candidates[index], false)}
        onSwipedRight={(index) => handleSwipe(candidates[index], true)}
        renderCard={(card) => (card ? <SwipeCard candidate={card} /> : null)}
        backgroundColor="transparent"
        stackSize={2}
        stackScale={4}
        animateCardOpacity
        verticalSwipe={false}
        overlayLabels={{
          left: {
            title: 'PASS',
            style: {
              label: { color: '#ef4444', fontSize: 24, fontWeight: 'bold', borderWidth: 2, borderColor: '#ef4444', padding: 8, borderRadius: 8 },
              wrapper: { flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'flex-start', marginTop: 40, marginLeft: -40 },
            },
          },
          right: {
            title: 'PIWO!',
            style: {
              label: { color: '#f97c07', fontSize: 24, fontWeight: 'bold', borderWidth: 2, borderColor: '#f97c07', padding: 8, borderRadius: 8 },
              wrapper: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', marginTop: 40, marginLeft: 40 },
            },
          },
        }}
      />

      <View className="flex-row justify-center gap-8 mt-2">
        <Button
          title="✕ Pass"
          variant="danger"
          onPress={() => swiperRef.current?.swipeLeft()}
        />
        <Button
          title="🍺 Piwo!"
          onPress={() => swiperRef.current?.swipeRight()}
        />
      </View>
    </View>
  );
}
