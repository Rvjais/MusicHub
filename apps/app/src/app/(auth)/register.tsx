import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Lock, Mail, Mic2, Phone, User } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Pressable, Text, View, type TextInputInstance } from 'react-native';
import {
  ARTIST_CATEGORIES,
  EVENT_TYPES,
  PUNJAB_CITIES,
  subcategoriesOf,
} from '@showwale/shared';
import {
  AuthButton,
  AuthError,
  AuthField,
  AuthFooter,
  AuthScreen,
  roleFromParam,
} from '@/components/AuthScreen';
import { InkIcon } from '@/components/InkIcon';
import { SelectField } from '@/components/SelectField';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';

export default function RegisterScreen() {
  const router = useRouter();
  const role = roleFromParam(useLocalSearchParams<{ role?: string }>().role);
  const isArtist = role === 'artist';
  const { signUpWithEmail } = useShowWale();

  // Artists have more to fill in, so their form comes in two steps.
  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState('');
  const [stageName, setStageName] = useState('');
  const [category, setCategory] = useState('');
  const [subcategories, setSubcategories] = useState<string[]>([]);
  const [eventTypes, setEventTypes] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>('Ludhiana');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const showAccount = !isArtist || step === 1;
  const showDetails = !isArtist || step === 2;

  const accountProblem = () => {
    if (!fullName.trim()) return tr('Enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return tr('Enter a valid email address.');
    if (password.length < 6) return tr('Use a password of at least 6 characters.');
    return null;
  };
  const actProblem = () => {
    if (!category) return tr('Choose what you do.');
    if (!subcategories.length) return tr('Choose at least one {0} type.', tr(category));
    if (!eventTypes.length) return tr('Choose at least one event you perform at.');
    return null;
  };

  const handleNext = () => {
    const problem = accountProblem();
    setErrorMsg(problem);
    if (!problem) setStep(2);
  };

  const handleRegister = async () => {
    const problem = accountProblem() ?? (isArtist ? actProblem() : null);
    setErrorMsg(problem);
    if (problem) return;

    setSubmitting(true);
    const res = await signUpWithEmail({
      email,
      password,
      fullName,
      phone,
      city,
      role,
      stageName: isArtist ? stageName || fullName : undefined,
      category: isArtist ? category : undefined,
      subcategories: isArtist ? subcategories : undefined,
      eventTypes: isArtist ? eventTypes : undefined,
    });
    setSubmitting(false);

    if (res.needsVerification) {
      router.replace({
        pathname: '/email-verification',
        params: { email: email.trim(), role },
      });
    } else if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  return (
    <AuthScreen
      // A new page each time, so it opens scrolled to the top.
      key={`${role}-${step}`}
      role={role}
      title={
        !isArtist
          ? tr('Create your manager account')
          : step === 1
            ? tr('Create your artist account')
            : tr('Tell us about your act')
      }
      subtitle={
        !isArtist
          ? tr('Free to join. Start finding artists right away.')
          : step === 1
            ? tr('Free to join. It takes about a minute.')
            : tr('This is how event managers will find you.')
      }
    >
      {isArtist && (
        <View className="mb-5 flex-row items-center gap-3">
          {step === 2 && (
            <Pressable
              onPress={() => {
                setErrorMsg(null);
                setStep(1);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={tr('Back to step 1')}
              className="h-8 w-8 items-center justify-center rounded-full border border-[#E6DADF] dark:border-white/15 active:opacity-70"
            >
              <InkIcon icon={ArrowLeft} size={15} />
            </Pressable>
          )}
          <View className="flex-1 flex-row gap-1.5">
            <View className="h-1.5 flex-1 rounded-full bg-[#E11D48]" />
            <View
              className={`h-1.5 flex-1 rounded-full ${
                step === 2 ? 'bg-[#E11D48]' : 'bg-[#F1E6EA] dark:bg-white/15'
              }`}
            />
          </View>
          <Text className="text-[11px] font-bold text-[#786C72] dark:text-[#A89BA1]">
            {tr('Step {0} of 2', step)}
          </Text>
        </View>
      )}

      {showAccount && (
        <>
          <AuthField
            label={tr('Full name')}
            icon={User}
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            placeholder={tr('e.g., Gurpreet Sandhu')}
          />
          <AuthField
            label={tr('Email')}
            icon={Mail}
            inputRef={emailRef}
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
            label={tr('Password')}
            icon={Lock}
            password
            inputRef={passwordRef}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={isArtist ? handleNext : undefined}
            placeholder={tr('At least 6 characters')}
          />
        </>
      )}

      {showDetails && (
        <>
          {isArtist && (
            <>
              <AuthField
                label={tr('Stage or band name (optional)')}
                icon={Mic2}
                value={stageName}
                onChangeText={setStageName}
                placeholder={tr('e.g., Sandhu Live')}
                hint={tr('Leave empty to use your full name.')}
              />
              <SelectField
                label={tr('What do you do?')}
                placeholder={tr('Choose a category')}
                options={ARTIST_CATEGORIES}
                selected={category ? [category] : []}
                onChange={([next]) => {
                  if (next !== category) setSubcategories([]);
                  setCategory(next);
                }}
              />
              {category !== '' && (
                <SelectField
                  key={category}
                  label={tr('{0} type', tr(category))}
                  placeholder={tr('Choose one or more')}
                  options={subcategoriesOf(category)}
                  selected={subcategories}
                  onChange={setSubcategories}
                  multiple
                />
              )}
              <SelectField
                label={tr('Events you perform at')}
                placeholder={tr('Choose one or more')}
                options={EVENT_TYPES}
                selected={eventTypes}
                onChange={setEventTypes}
                multiple
              />
            </>
          )}
          <SelectField
            label={tr('Home city')}
            placeholder={tr('Choose your city')}
            options={PUNJAB_CITIES}
            selected={[city]}
            onChange={([next]) => setCity(next)}
          />
          <AuthField
            label={tr('Phone number (optional)')}
            icon={Phone}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="98761 44556"
          />
        </>
      )}

      {errorMsg && <AuthError>{tr(errorMsg)}</AuthError>}
      {isArtist && step === 1 ? (
        <AuthButton onPress={handleNext}>{tr('Continue')}</AuthButton>
      ) : (
        <AuthButton disabled={submitting} onPress={() => void handleRegister()}>
          {submitting ? tr('Creating your account...') : tr('Create account')}
        </AuthButton>
      )}

      <AuthFooter
        page="register"
        role={role}
        onSwitchRole={() => {
          setErrorMsg(null);
          setStep(1);
          router.setParams({ role: isArtist ? 'manager' : 'artist' });
        }}
      />
    </AuthScreen>
  );
}
