import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MessageBubble } from '@/src/components/MessageBubble';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/contexts/AuthContext';
import { useMessages, useSendMessage } from '@/src/hooks/useChat';

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { user } = useAuth();
  const { messages, isLoading } = useMessages(matchId ?? '');
  const sendMessage = useSendMessage(matchId ?? '');
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (/https?:\/\/|data:image/i.test(trimmed)) {
      Alert.alert('Tylko tekst', 'W czacie BeerMate wysyłasz wyłącznie wiadomości tekstowe.');
      return;
    }

    try {
      await sendMessage.mutateAsync(trimmed);
      setText('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      Alert.alert('Błąd', e instanceof Error ? e.message : 'Nie udało się wysłać.');
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-night-900"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-beer-400">Ładowanie czatu...</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => (
            <MessageBubble message={item} isOwn={item.sender_id === user?.id} />
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-20">
              <Text className="text-beer-400 text-center">
                Napisz pierwszą wiadomość — np. „Piwo dziś wieczorem?” 🍺
              </Text>
            </View>
          }
        />
      )}

      <View className="flex-row items-end px-4 py-3 border-t border-night-700 bg-night-900 gap-2">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Wiadomość tekstowa..."
          placeholderTextColor="#8a7355"
          multiline
          maxLength={2000}
          className="flex-1 bg-night-800 rounded-2xl px-4 py-3 text-beer-50 max-h-28"
        />
        <Button
          title="Wyślij"
          onPress={handleSend}
          loading={sendMessage.isPending}
          disabled={!text.trim()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
