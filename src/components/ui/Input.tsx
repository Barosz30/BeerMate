import { Text, TextInput, TextInputProps, View } from 'react-native';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className, ...props }: InputProps) {
  return (
    <View className="mb-4">
      {label ? <Text className="text-beer-200 mb-2 font-medium">{label}</Text> : null}
      <TextInput
        placeholderTextColor="#8a7355"
        className={`bg-night-800 border border-beer-800/40 rounded-xl px-4 py-3 text-beer-50 text-base ${className ?? ''}`}
        {...props}
      />
      {error ? <Text className="text-red-400 text-sm mt-1">{error}</Text> : null}
    </View>
  );
}
