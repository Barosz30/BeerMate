type SignUpResponse = {
  user: { id: string } | null;
  session: unknown;
} | null;

/** Konto utworzone, ale sesja wymaga potwierdzenia adresu email w Supabase. */
export function isSignUpPendingEmailConfirmation(data: SignUpResponse): boolean {
  return Boolean(data?.user?.id && !data.session);
}
