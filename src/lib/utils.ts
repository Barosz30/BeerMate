import type { AuthError } from '@supabase/supabase-js';

const EMAIL_ALREADY_REGISTERED_MESSAGE =
  'Konto z tym adresem email jest już zajęte. Zaloguj się lub użyj innego adresu.';

export type SignUpAlert = {
  title: string;
  message: string;
};

type SignUpData = {
  user: { identities?: { id: string }[] } | null;
} | null;

export function isSignUpEmailTaken(data: SignUpData, error: AuthError | null): boolean {
  // Tylko jawna pusta tablica — undefined oznacza nowe konto (np. przed potwierdzeniem email).
  if (data?.user?.identities?.length === 0) {
    return true;
  }

  if (!error) {
    return false;
  }

  const message = error.message.toLowerCase();
  const code = error.code?.toLowerCase() ?? '';

  return (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('already been registered') ||
    message.includes('user already exists') ||
    message.includes('email address is already')
  );
}

function isSignUpRateLimited(error: AuthError): boolean {
  const message = error.message.toLowerCase();
  const code = error.code?.toLowerCase() ?? '';

  return (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit')
  );
}

export function getSignUpAlert(data: SignUpData, error: AuthError | null): SignUpAlert {
  if (isSignUpEmailTaken(data, error)) {
    return { title: 'Konto zajęte', message: EMAIL_ALREADY_REGISTERED_MESSAGE };
  }

  if (!error) {
    return {
      title: 'Rejestracja nieudana',
      message: 'Nie udało się utworzyć konta. Spróbuj ponownie.',
    };
  }

  if (isSignUpRateLimited(error)) {
    return {
      title: 'Zbyt wiele prób',
      message: 'Odczekaj kilka minut i spróbuj ponownie.',
    };
  }

  const code = error.code?.toLowerCase() ?? '';
  const message = error.message.toLowerCase();

  if (
    code === 'weak_password' ||
    (message.includes('password') &&
      (message.includes('weak') ||
        message.includes('too short') ||
        message.includes('at least') ||
        message.includes('characters') ||
        message.includes('pwned') ||
        message.includes('common')))
  ) {
    return {
      title: 'Słabe hasło',
      message:
        'Hasło nie spełnia wymagań bezpieczeństwa. Użyj co najmniej 8 znaków, w tym litery i cyfry.',
    };
  }

  if (
    code === 'email_address_invalid' ||
    code === 'invalid_email' ||
    (message.includes('email') &&
      (message.includes('invalid') || message.includes('valid') || message.includes('format')))
  ) {
    return {
      title: 'Nieprawidłowy email',
      message: 'Podaj poprawny adres email (np. jan@example.com).',
    };
  }

  if (code === 'signup_disabled' || code === 'email_provider_disabled') {
    return {
      title: 'Rejestracja niedostępna',
      message: 'Rejestracja kont jest obecnie wyłączona. Spróbuj ponownie później.',
    };
  }

  if (code === 'user_banned') {
    return {
      title: 'Konto zablokowane',
      message: 'To konto zostało zablokowane. Skontaktuj się z pomocą techniczną.',
    };
  }

  if (code === 'validation_failed' || message.includes('validation')) {
    return {
      title: 'Nieprawidłowe dane',
      message: 'Sprawdź wprowadzone dane i spróbuj ponownie.',
    };
  }

  if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
    return {
      title: 'Brak połączenia',
      message: 'Sprawdź połączenie z internetem i spróbuj ponownie.',
    };
  }

  return {
    title: 'Rejestracja nieudana',
    message: error.message || 'Nie udało się utworzyć konta. Spróbuj ponownie.',
  };
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function calculateAge(birthDate: string): number {
  const birth = parseISODate(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `~${Math.round(meters / 100) * 100} m`;
  }
  const km = meters / 1000;
  if (km < 10) {
    return `~${km.toFixed(1)} km`;
  }
  return `~${Math.round(km)} km`;
}

function appendAvatarCacheBuster(url: string, cacheBuster?: string | number | null): string {
  if (!cacheBuster) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${encodeURIComponent(String(cacheBuster))}`;
}

/** Strips bucket prefix / leading slash so storage paths always match upload format. */
export function normalizeAvatarStoragePath(path: string): string {
  return path.replace(/^avatars\//, '').replace(/^\//, '');
}

export function getAvatarUrl(
  avatarPath: string | null | undefined,
  cacheBuster?: string | number | null
): string | null {
  if (!avatarPath?.trim()) return null;
  if (avatarPath.startsWith('http')) {
    return appendAvatarCacheBuster(avatarPath, cacheBuster);
  }
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const normalized = normalizeAvatarStoragePath(avatarPath);
  const encodedPath = normalized
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = `${base}/storage/v1/object/public/avatars/${encodedPath}`;
  return appendAvatarCacheBuster(url, cacheBuster);
}

export function isAdult(birthDate: string): boolean {
  return calculateAge(birthDate) >= 18;
}

export function formatDatePolish(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? parseISODate(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMaxBirthDate(): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 18);
  return date;
}

export function getMinBirthDate(): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 100);
  return date;
}

export function getDefaultBirthDate(): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 25);
  return date;
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
}
