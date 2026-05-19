import { Text, View } from 'react-native';

import { formatMessageTime } from '@/src/lib/utils';
import type { Message } from '@/src/types/database';

type MessageBubbleProps = {
  message: Message;
  isOwn: boolean;
};

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  return (
    <View className={`mb-2 max-w-[80%] ${isOwn ? 'self-end' : 'self-start'}`}>
      <View
        className={`rounded-2xl px-4 py-3 ${
          isOwn ? 'bg-beer-500 rounded-br-sm' : 'bg-night-700 rounded-bl-sm'
        }`}
      >
        <Text className={isOwn ? 'text-night-900' : 'text-beer-50'}>{message.body}</Text>
      </View>
      <Text className={`text-xs text-beer-600 mt-1 ${isOwn ? 'text-right' : ''}`}>
        {formatMessageTime(message.created_at)}
      </Text>
    </View>
  );
}
