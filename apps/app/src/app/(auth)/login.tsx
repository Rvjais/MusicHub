import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Pressable, Text, type TextInputInstance } from 'react-native';
import {
  AuthButton,
  AuthError,
  AuthField,
  AuthFooter,
  AuthScreen,
  roleFromParam,
} from '@/components/AuthScreen';
import { useShowWale } from '@/context/ShowWaleContext';

export default function LoginScreen() {
  const router = useRouter();
  // Only changes how the page looks: the account decides where people land.
  const role = roleFromParam(useLocalSearchParams<{ role?: string }>().role);
  const { signInWithEmail } = useShowWale();

  // Sign-in is email + password only. Phone/SMS OTP was removed from the UI
  // (no SMS provider); the unused helpers remain in ShowWaleContext.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const handleEmailLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (res.error && /not confirmed/i.test(res.error)) {
      router.push({ pathname: '/email-verification', params: { email: email.trim(), role } });
    } else if (res.error) {
      setErrorMsg(
        /invalid login credentials/i.test(res.error)
          ? 'That email and password don’t match. Check them and try again.'
          : res.error
      );
    } else {
      router.replace('/');
    }
  };

  return (
    <AuthScreen
      key={role}
      role={role}
      title={role === 'artist' ? 'Artist sign in' : 'Event manager sign in'}
    >
      <AuthField
        label="Email"
        icon={Mail}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        placeholder="you@example.com"
      />
      <AuthField
        label="Password"
        icon={Lock}
        password
        inputRef={passwordRef}
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void handleEmailLogin()}
        placeholder="Your password"
      />
      <Link href={{ pathname: '/forgot-password', params: { role } }} asChild>
        <Pressable hitSlop={10} accessibilityRole="link" className="-mt-1.5 mb-3 self-end py-1.5">
          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
            Forgot password?
          </Text>
        </Pressable>
      </Link>

      {errorMsg && <AuthError>{errorMsg}</AuthError>}
      <AuthButton disabled={submitting} onPress={() => void handleEmailLogin()}>
        {submitting ? 'Signing in...' : 'Sign in'}
      </AuthButton>
      <AuthFooter
        page="login"
        role={role}
        onSwitchRole={() => {
          setErrorMsg(null);
          router.setParams({ role: role === 'artist' ? 'manager' : 'artist' });
        }}
      />
    </AuthScreen>
  );
}
