# BeerMate 🍺

Aplikacja React Native (Expo) do znajdowania kolegów na piwo w okolicy. Swipe jak Tinder, czat tekstowy po matchu, publiczne opinie przed i po matchu.

## Stack

- **Expo SDK 52** + **expo-router**
- **Supabase** (Auth, Postgres + PostGIS, Realtime, Storage)
- **NativeWind** (Tailwind)
- **TanStack Query**

## Szybki start

### 1. Supabase

1. Utwórz projekt na [supabase.com](https://supabase.com)
2. W **SQL Editor** wklej i uruchom plik:
   `supabase/migrations/20250515000000_initial.sql`
3. W **Authentication → Providers** włącz Email
4. Skopiuj **Project URL** i **anon key**

### 2. Aplikacja

```bash
cd beermate
cp .env.example .env
# Uzupełnij EXPO_PUBLIC_SUPABASE_URL i EXPO_PUBLIC_SUPABASE_ANON_KEY

npm install
npx expo start
```

### 3. Test na urządzeniu

- Zainstaluj **Expo Go** na iOS/Android
- Zeskanuj QR z terminala
- Lokalizacja wymaga **fizycznego urządzenia** (nie emulatora)

## Funkcje MVP

| Funkcja | Opis |
|---------|------|
| Rejestracja / logowanie | Email + hasło, wiek 18+ |
| Onboarding | Avatar, bio, **wymagana lokalizacja** |
| Discover | Swipe lewo/prawo, filtr po promieniu (PostGIS) |
| Profil użytkownika | Opinie widoczne **przed** matchem |
| Match | Obustronny like → czat |
| Czat | Tylko tekst, Realtime, bez załączników |
| Opinie | Wystawianie tylko po matchu (RLS) |

## Build (EAS)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform all --profile preview
```

## Struktura

```
app/           # Ekrany (expo-router)
src/
  components/  # UI, SwipeCard, ReviewList...
  contexts/    # Auth
  hooks/       # discover, matches, chat, reviews
  lib/         # supabase client, utils
supabase/
  migrations/  # Schema SQL
```

## Uwagi

- Bez skonfigurowanego `.env` aplikacja pokazuje ekran **setup**
- Promień wyszukiwania: 5–50 km (domyślnie 10)
- Odległość na kartach jest zaokrąglana (`~2 km`)
