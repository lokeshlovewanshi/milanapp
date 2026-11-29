import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Signup is now unified directly inside the email & password screen (`/login?mode=signup`).
 * Any route landing here redirects seamlessly to `/login` with signup mode active.
 */
export default function RegisterScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const emailParam = params.email ? `&email=${encodeURIComponent(params.email)}` : '';
  return <Redirect href={`/login?mode=signup${emailParam}`} />;
}
