import { isSignUpPendingEmailConfirmation } from '@/src/lib/auth';
import {
  calculateAge,
  formatDateISO,
  formatDatePolish,
  getAvatarUrl,
  getSignUpAlert,
  isAdult,
  isSignUpEmailTaken,
  normalizeAvatarStoragePath,
  parseISODate,
} from '@/src/lib/utils';
import {
  isValidDisplayName,
  isValidEmail,
  isValidPassword,
  validateRegistrationForm,
} from '@/src/lib/validation';

describe('isSignUpEmailTaken', () => {
  it('returns true when identities array is empty', () => {
    expect(isSignUpEmailTaken({ user: { identities: [] } }, null)).toBe(true);
  });

  it('returns false when identities is undefined (pending email confirmation)', () => {
    expect(isSignUpEmailTaken({ user: { identities: undefined } }, null)).toBe(false);
  });

  it('detects user_already_exists error code', () => {
    expect(
      isSignUpEmailTaken(null, {
        message: 'x',
        name: 'AuthApiError',
        status: 400,
        code: 'user_already_exists',
      })
    ).toBe(true);
  });
});

describe('getSignUpAlert', () => {
  it('maps duplicate email to Polish message', () => {
    const alert = getSignUpAlert({ user: { identities: [] } }, null);
    expect(alert.title).toBe('Konto zajęte');
    expect(alert.message).toContain('już zajęte');
  });

  it('maps rate limit errors', () => {
    const alert = getSignUpAlert(null, {
      message: 'rate limit exceeded',
      name: 'AuthApiError',
      status: 429,
      code: 'over_request_rate_limit',
    });
    expect(alert.title).toBe('Zbyt wiele prób');
  });
});

describe('isSignUpPendingEmailConfirmation', () => {
  it('is true when user exists without session', () => {
    expect(
      isSignUpPendingEmailConfirmation({
        user: { id: 'uuid' },
        session: null,
      })
    ).toBe(true);
  });

  it('is false when session is present', () => {
    expect(
      isSignUpPendingEmailConfirmation({
        user: { id: 'uuid' },
        session: { access_token: 'x' },
      })
    ).toBe(false);
  });
});

describe('getAvatarUrl', () => {
  const originalUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

  beforeAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = originalUrl;
  });

  it('returns null for empty path', () => {
    expect(getAvatarUrl(null)).toBeNull();
    expect(getAvatarUrl('')).toBeNull();
    expect(getAvatarUrl('   ')).toBeNull();
  });

  it('normalizes bucket prefix and encodes path segments', () => {
    const url = getAvatarUrl('avatars/user-id/avatar 1.jpg');
    expect(url).toBe(
      'https://test.supabase.co/storage/v1/object/public/avatars/user-id/avatar%201.jpg'
    );
  });

  it('appends cache buster', () => {
    const url = getAvatarUrl('user-id/avatar.jpg', '2025-05-19T12:00:00Z');
    expect(url).toContain('?v=2025-05-19T12%3A00%3A00Z');
  });
});

describe('normalizeAvatarStoragePath', () => {
  it('strips avatars prefix and leading slash', () => {
    expect(normalizeAvatarStoragePath('avatars/u/a.jpg')).toBe('u/a.jpg');
    expect(normalizeAvatarStoragePath('/u/a.jpg')).toBe('u/a.jpg');
  });
});

describe('age and dates', () => {
  it('parseISODate builds local date', () => {
    const d = parseISODate('1995-06-15');
    expect(d.getFullYear()).toBe(1995);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(15);
  });

  it('isAdult returns true for 18+ birth date', () => {
    const adultBirth = formatDateISO(new Date(new Date().getFullYear() - 25, 0, 1));
    expect(isAdult(adultBirth)).toBe(true);
    expect(calculateAge(adultBirth)).toBeGreaterThanOrEqual(18);
  });

  it('isAdult returns false for minor', () => {
    const minorBirth = formatDateISO(new Date(new Date().getFullYear() - 10, 0, 1));
    expect(isAdult(minorBirth)).toBe(false);
  });

  it('formatDatePolish formats ISO to DD-MM-YYYY', () => {
    expect(formatDatePolish('1995-06-15')).toBe('15-06-1995');
  });
});

describe('validation', () => {
  it('validates email format', () => {
    expect(isValidEmail('jan@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('validates display name length and characters', () => {
    expect(isValidDisplayName('Jan')).toBe(true);
    expect(isValidDisplayName('J')).toBe(false);
    expect(isValidDisplayName(' x')).toBe(false);
  });

  it('validates password strength', () => {
    expect(isValidPassword('abcdefgh')).toBe(false);
    expect(isValidPassword('abc12345')).toBe(true);
    expect(isValidPassword('short1')).toBe(false);
  });

  it('requires terms and privacy acceptance', () => {
    const result = validateRegistrationForm({
      email: 'jan@example.com',
      password: 'abc12345',
      confirmPassword: 'abc12345',
      displayName: 'Janek',
      birthDate: '1995-06-15',
      acceptedTerms: true,
      acceptedPrivacy: false,
    });
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.title).toBe('Wymagana zgoda');
    }
  });
});
