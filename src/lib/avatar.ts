import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

import { supabase } from '@/src/lib/supabase';
import { normalizeAvatarStoragePath } from '@/src/lib/utils';

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function readImageBytes(uri: string): Promise<ArrayBuffer> {
  try {
    const response = await fetch(uri);
    if (response.ok) {
      return response.arrayBuffer();
    }
  } catch {
    // fetch often fails for content:// on Android — fall back below
  }

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return base64ToArrayBuffer(base64);
}

async function cropToSquare(uri: string, width?: number, height?: number): Promise<string> {
  try {
    if (width && height) {
      const size = Math.min(width, height);
      const originX = Math.floor((width - size) / 2);
      const originY = Math.floor((height - size) / 2);

      const cropped = await ImageManipulator.manipulateAsync(
        uri,
        [
          { crop: { originX, originY, width: size, height: size } },
          { resize: { width: 512 } },
        ],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      return cropped.uri;
    }

    const resized = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 512 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    return resized.uri;
  } catch (e) {
    throw new Error(
      e instanceof Error ? e.message : 'Nie udało się przetworzyć zdjęcia. Spróbuj ponownie.'
    );
  }
}

export async function pickAvatarImage(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Brak dostępu',
      'BeerMate potrzebuje dostępu do galerii, aby ustawić zdjęcie profilowe.'
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  const asset = result.assets[0];
  return cropToSquare(asset.uri, asset.width, asset.height);
}

async function removeStaleAvatars(userId: string, keepPath: string): Promise<void> {
  const { data, error } = await supabase.storage.from('avatars').list(userId);
  if (error || !data?.length) return;

  const paths = data
    .map((file) => `${userId}/${file.name}`)
    .filter((path) => path !== keepPath);

  if (paths.length > 0) {
    await supabase.storage.from('avatars').remove(paths);
  }
}

export async function uploadAvatarImage(userId: string, localUri: string): Promise<string> {
  try {
    const path = `${userId}/avatar-${Date.now()}.jpg`;
    const fileData = await readImageBytes(localUri);

    const { error } = await supabase.storage.from('avatars').upload(path, fileData, {
      contentType: 'image/jpeg',
      upsert: false,
    });

    if (error) {
      throw error;
    }

    void removeStaleAvatars(userId, path);
    return path;
  } catch (e) {
    throw new Error(
      e instanceof Error ? e.message : 'Nie udało się wysłać zdjęcia na serwer.'
    );
  }
}

export async function persistAvatarPath(userId: string, path: string): Promise<void> {
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export function isRemoteAvatarUri(uri: string | null | undefined): boolean {
  return !!uri && (uri.startsWith('http://') || uri.startsWith('https://'));
}

export function getAvatarPreviewStyle(size: number) {
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    overflow: 'hidden' as const,
  };
}

export async function getSignedAvatarUrl(
  avatarPath: string,
  cacheBuster?: string | number | null
): Promise<string | null> {
  const normalized = normalizeAvatarStoragePath(avatarPath);
  const { data, error } = await supabase.storage
    .from('avatars')
    .createSignedUrl(normalized, 60 * 60);

  if (error || !data?.signedUrl) return null;

  if (!cacheBuster) return data.signedUrl;
  const separator = data.signedUrl.includes('?') ? '&' : '?';
  return `${data.signedUrl}${separator}v=${encodeURIComponent(String(cacheBuster))}`;
}
