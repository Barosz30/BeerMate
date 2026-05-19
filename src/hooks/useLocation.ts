import * as Location from 'expo-location';

import { supabase } from '@/src/lib/supabase';

export async function requestAndUpdateLocation(): Promise<{
  success: boolean;
  error?: string;
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    return {
      success: false,
      error: 'Brak dostępu do lokalizacji. Włącz ją w ustawieniach telefonu.',
    };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { error } = await supabase.rpc('update_location', {
    p_lat: position.coords.latitude,
    p_lng: position.coords.longitude,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
