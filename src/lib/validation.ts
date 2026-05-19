export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 30;
export const PASSWORD_MIN_LENGTH = 8;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISPLAY_NAME_REGEX = /^[\p{L}\p{N}][\p{L}\p{N}\s._-]*$/u;
const HAS_LETTER_REGEX = /[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const HAS_DIGIT_REGEX = /\d/;

export type ValidationResult =
  | { valid: true }
  | { valid: false; title: string; message: string };

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length > 0 && EMAIL_REGEX.test(trimmed);
}

export function isValidDisplayName(displayName: string): boolean {
  const trimmed = displayName.trim();
  if (trimmed.length < DISPLAY_NAME_MIN_LENGTH || trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
    return false;
  }
  return DISPLAY_NAME_REGEX.test(trimmed);
}

export function isValidPassword(password: string): boolean {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return false;
  }
  return HAS_LETTER_REGEX.test(password) && HAS_DIGIT_REGEX.test(password);
}

export function validateRegistrationForm(input: {
  email: string;
  password: string;
  confirmPassword: string;
  displayName: string;
  birthDate: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
}): ValidationResult {
  if (!input.displayName.trim() || !input.email.trim() || !input.password || !input.birthDate) {
    return {
      valid: false,
      title: 'Brak danych',
      message: 'Wypełnij wszystkie pola, aby utworzyć konto.',
    };
  }

  if (!isValidDisplayName(input.displayName)) {
    return {
      valid: false,
      title: 'Nieprawidłowy nick',
      message: `Nick musi mieć ${DISPLAY_NAME_MIN_LENGTH}–${DISPLAY_NAME_MAX_LENGTH} znaków i może zawierać litery, cyfry, spacje oraz . _ -`,
    };
  }

  if (!isValidEmail(input.email)) {
    return {
      valid: false,
      title: 'Nieprawidłowy email',
      message: 'Podaj poprawny adres email (np. jan@example.com).',
    };
  }

  if (input.password !== input.confirmPassword) {
    return {
      valid: false,
      title: 'Hasła się nie zgadzają',
      message: 'Hasło i potwierdzenie hasła muszą być identyczne.',
    };
  }

  if (!isValidPassword(input.password)) {
    return {
      valid: false,
      title: 'Słabe hasło',
      message: `Hasło musi mieć co najmniej ${PASSWORD_MIN_LENGTH} znaków, w tym literę i cyfrę.`,
    };
  }

  if (!input.acceptedTerms || !input.acceptedPrivacy) {
    return {
      valid: false,
      title: 'Wymagana zgoda',
      message: 'Zaakceptuj regulamin oraz politykę prywatności, aby utworzyć konto.',
    };
  }

  return { valid: true };
}
