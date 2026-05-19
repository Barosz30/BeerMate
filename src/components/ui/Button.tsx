import { ActivityIndicator, Pressable, Text } from 'react-native';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
};

const variantStyles = {
  primary: 'bg-beer-500 active:bg-beer-600',
  secondary: 'bg-night-700 active:bg-night-800',
  danger: 'bg-red-600 active:bg-red-700',
  ghost: 'bg-transparent border border-beer-500/40',
};

const textStyles = {
  primary: 'text-night-900 font-bold',
  secondary: 'text-beer-100 font-semibold',
  danger: 'text-white font-semibold',
  ghost: 'text-beer-400 font-semibold',
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`rounded-2xl px-6 py-4 items-center justify-center ${variantStyles[variant]} ${
        disabled || loading ? 'opacity-50' : ''
      }`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#1a1208' : '#ffecc7'} />
      ) : (
        <Text className={`text-base ${textStyles[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}
