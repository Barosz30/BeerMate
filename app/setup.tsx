import { ScrollView, Text, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';

export default function SetupScreen() {
  return (
    <View className="flex-1 bg-night-900 justify-center px-6">
      <ScrollView>
        <Text className="text-4xl font-bold text-beer-400 mb-2">BeerMate 🍺</Text>
        <Text className="text-beer-200 text-lg mb-8">
          Skonfiguruj Supabase, aby uruchomić aplikację.
        </Text>

        <View className="bg-night-800 rounded-2xl p-5 mb-6">
          <Text className="text-beer-100 font-semibold mb-3">Kroki:</Text>
          <Text className="text-beer-300 mb-2">
            1. Utwórz projekt na supabase.com
          </Text>
          <Text className="text-beer-300 mb-2">
            2. Uruchom migrację z pliku supabase/migrations/20250515000000_initial.sql
          </Text>
          <Text className="text-beer-300 mb-2">
            3. Skopiuj .env.example do .env i uzupełnij klucze
          </Text>
          <Text className="text-beer-300">
            4. Uruchom ponownie: npx expo start
          </Text>
        </View>

        <Text className="text-beer-500 text-sm">
          EXPO_PUBLIC_SUPABASE_URL i EXPO_PUBLIC_SUPABASE_ANON_KEY są wymagane.
        </Text>
      </ScrollView>
    </View>
  );
}
