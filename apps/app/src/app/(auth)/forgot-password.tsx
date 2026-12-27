import { useLocalSearchParams, useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import {
  AuthButton,
  AuthError,
  AuthField,
  AuthScreen,
  roleFromParam,
} from '@/components/AuthScreen';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const role = roleFromParam(useLocalSearchParams<{ role?: string }>().role);
  const { requestPasswordReset } = useShowWale();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSend = async () => {
    setErrorMsg(null);
    if (!email.trim()) {
      setErrorMsg(tr('Enter the email you signed up with.'));
      return;
    }
    setSending(true);
    const res = await requestPasswordReset(email);
    setSending(false);
    if (res.error) setErrorMsg(res.error);
    else setSent(true);
  };

  return (
    <AuthScreen
      role={role}
      title={sent ? tr('Check your email') : tr('Reset your password')}
      subtitle={
        sent
          ? tr('If {0} has an account, a link to set a new password is on its way. Check your spam folder too.', email.trim())
          : tr('Enter your email and we’ll send you a link to set a new one.')
      }
    >
      {!sent && (
        <>
          <AuthField
            label={tr('Email')}
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={() => void handleSend()}
            placeholder="you@example.com"
          />
          {errorMsg && <AuthError>{tr(errorMsg)}</AuthError>}
          <AuthButton disabled={sending} onPress={() => void handleSend()}>
            {sending ? tr('Sending...') : tr('Send reset link')}
          </AuthButton>
        </>
      )}
      <Pressable
        onPress={() => router.replace({ pathname: '/login', params: { role } })}
        hitSlop={12}
        accessibilityRole="link"
        className="mt-3 self-center py-2"
      >
        <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
          {tr('Back to sign in')}
        </Text>
      </Pressable>
    </AuthScreen>
  );
}
