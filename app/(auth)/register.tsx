import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { isAdult } from '@/src/lib/utils';
import { supabase } from '@/src/lib/supabase';

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !password || !displayName.trim() || !birthDate) {
      Alert.alert('Błąd', 'Wypełnij wszystkie pola.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Błąd', 'Hasła nie są identyczne.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Błąd', 'Hasło musi mieć co najmniej 6 znaków.');
      return;
    }

    if (!isAdult(birthDate)) {
      Alert.alert('Błąd', 'Musisz mieć ukończone 18 lat.');
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: displayName.trim(),
          birth_date: birthDate,
        },
      },
    });
    setLoading(false);

    if (error) {
      Alert.alert('Rejestracja nieudana', error.message);
      return;
    }

    if (data.user) {
      await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim(),
          birth_date: birthDate,
        })
        .eq('id', data.user.id);
    }

    Alert.alert(
      'Konto utworzone',
      'Uzupełnij profil i włącz lokalizację, aby zacząć odkrywać.',
      [{ text: 'OK', onPress: () => router.replace('/(auth)/onboarding') }]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-night-900"
    >
      <ScrollView contentContainerClassName="flex-grow px-6 py-12">
        <Text className="text-3xl font-bold text-beer-400 mb-2">Dołącz do BeerMate</Text>
        <Text className="text-beer-300 mb-8">Tylko dla osób 18+</Text>

        <Input label="Nick" value={displayName} onChangeText={setDisplayName} placeholder="Janek" />
        <Input
          label="Data urodzenia (RRRR-MM-DD)"
          value={birthDate}
          onChangeText={setBirthDate}
          placeholder="1995-06-15"
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Input label="Hasło" value={password} onChangeText={setPassword} secureTextEntry />
        <Input
          label="Potwierdź hasło"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <Button title="Zarejestruj się" onPress={handleRegister} loading={loading} />

        <Link href="/(auth)/login" asChild>
          <Text className="text-beer-400 text-center mt-6">
            Masz konto? <Text className="font-bold underline">Zaloguj się</Text>
          </Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
