import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

type CheckboxProps = {
  checked: boolean;
  onToggle: () => void;
  label: ReactNode;
  accessibilityLabel: string;
};

export function Checkbox({ checked, onToggle, label, accessibilityLabel }: CheckboxProps) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      className="flex-row items-start mb-3"
    >
      <View
        className={`w-6 h-6 rounded-md border mr-3 items-center justify-center mt-0.5 ${
          checked ? 'bg-beer-500 border-beer-500' : 'border-beer-800/60 bg-night-800'
        }`}
      >
        {checked ? <Ionicons name="checkmark" size={16} color="#1a1208" /> : null}
      </View>
      <View className="flex-1">{typeof label === 'string' ? <Text className="text-beer-200">{label}</Text> : label}</View>
    </Pressable>
  );
}
