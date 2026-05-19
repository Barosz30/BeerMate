import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { useHasReviewed, useSubmitReview } from '@/src/hooks/useReviews';

type ReviewFormProps = {
  revieweeId: string;
};

export function ReviewForm({ revieweeId }: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { data: hasReviewed } = useHasReviewed(revieweeId);
  const submitReview = useSubmitReview(revieweeId);

  if (hasReviewed) {
    return (
      <View className="bg-night-800 rounded-2xl p-4 mt-4">
        <Text className="text-beer-400 text-center">Już wystawiłeś opinię tej osobie.</Text>
      </View>
    );
  }

  const handleSubmit = async () => {
    try {
      await submitReview.mutateAsync({ rating, comment });
      Alert.alert('Dzięki!', 'Twoja opinia została dodana.');
      setComment('');
    } catch (e) {
      Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się dodać opinii.');
    }
  };

  return (
    <View className="bg-night-800 rounded-2xl p-4 mt-4 border border-beer-800/30">
      <Text className="text-beer-100 font-bold text-lg mb-3">Wystaw opinię</Text>
      <View className="flex-row justify-center mb-4">
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable key={star} onPress={() => setRating(star)} className="px-2">
            <Text className={`text-3xl ${star <= rating ? 'text-beer-400' : 'text-night-700'}`}>
              ★
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Komentarz (opcjonalnie)"
        placeholderTextColor="#8a7355"
        multiline
        maxLength={500}
        className="bg-night-700 rounded-xl px-4 py-3 text-beer-50 mb-4 min-h-[80px]"
      />
      <Button
        title="Wyślij opinię"
        onPress={handleSubmit}
        loading={submitReview.isPending}
      />
    </View>
  );
}
