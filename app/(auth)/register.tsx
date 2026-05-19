import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { DateInput } from '@/src/components/ui/DateInput';
import { Input } from '@/src/components/ui/Input';
import { isSignUpPendingEmailConfirmation } from '@/src/lib/auth';
import { supabase } from '@/src/lib/supabase';
import { getSignUpAlert, isAdult, isSignUpEmailTaken } from '@/src/lib/utils';
import {
  DISPLAY_NAME_MAX_LENGTH,
  validateRegistrationForm,
} from '@/src/lib/validation';

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const validation = validateRegistrationForm({
      email,
      password,
      confirmPassword,
      displayName,
      birthDate,
      acceptedTerms,
      acceptedPrivacy,
    });

    if (!validation.valid) {
      Alert.alert(validation.title, validation.message);
      return;
    }

    if (!isAdult(birthDate)) {
      Alert.alert('Wiek', 'BeerMate jest tylko dla osób pełnoletnich (18+).');
      return;
    }

    setLoading(true);
    try {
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

      if (error || isSignUpEmailTaken(data, error)) {
        const { title, message } = getSignUpAlert(data, error);
        Alert.alert(title, message);
        return;
      }

      if (isSignUpPendingEmailConfirmation(data)) {
        Alert.alert(
          'Potwierdź email',
          'Wysłaliśmy link aktywacyjny na Twój adres. Kliknij go, a następnie zaloguj się.',
          [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }]
        );
        return;
      }

      Alert.alert(
        'Konto utworzone',
        'Uzupełnij profil i włącz lokalizację, aby zacząć odkrywać.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/onboarding') }]
      );
    } catch {
      Alert.alert(
        'Rejestracja nieudana',
        'Wystąpił nieoczekiwany błąd. Sprawdź połączenie i spróbuj ponownie.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-night-900"
    >
      <ScrollView
        contentContainerClassName="flex-grow px-6 py-12"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-3xl font-bold text-beer-400 mb-2">Dołącz do BeerMate</Text>
        <Text className="text-beer-300 mb-8">Tylko dla osób 18+</Text>

        <Input
          label="Nick"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Janek"
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          accessibilityLabel="Nick"
        />
        <DateInput
          label="Data urodzenia (DD-MM-RRRR)"
          value={birthDate}
          onChange={setBirthDate}
          placeholder="15-06-1995"
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          accessibilityLabel="Email"
        />
        <Input
          label="Hasło"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          accessibilityLabel="Hasło"
        />
        <Input
          label="Potwierdź hasło"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          accessibilityLabel="Potwierdzenie hasła"
        />

        <View className="mb-4">
          <Checkbox
            checked={acceptedTerms}
            onToggle={() => setAcceptedTerms((v) => !v)}
            accessibilityLabel="Akceptuję regulamin"
            label={
              <Text className="text-beer-200">
                Akceptuję <Text className="text-beer-400 font-semibold">regulamin</Text> BeerMate
              </Text>
            }
          />
          <Checkbox
            checked={acceptedPrivacy}
            onToggle={() => setAcceptedPrivacy((v) => !v)}
            accessibilityLabel="Akceptuję politykę prywatności"
            label={
              <Text className="text-beer-200">
                Akceptuję{' '}
                <Text className="text-beer-400 font-semibold">politykę prywatności</Text> (RODO,
                lokalizacja, zdjęcie profilowe)
              </Text>
            }
          />
        </View>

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
