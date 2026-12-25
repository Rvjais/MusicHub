import { cssInterop } from 'nativewind';
import React from 'react';
import type { ScrollViewProps } from 'react-native';
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardProvider,
} from 'react-native-keyboard-controller';

/*
 * The app draws edge to edge, so Android no longer shrinks it when the keyboard
 * opens. These keep the field being typed in above the keyboard.
 * Browsers do this themselves; see index.web.tsx.
 */

cssInterop(KeyboardAwareScrollView, { className: 'style' });
cssInterop(KeyboardAvoidingView, { className: 'style' });

export { KeyboardProvider };

/** A ScrollView for forms: scrolls the focused field above the keyboard. */
export function FormScrollView(props: ScrollViewProps) {
  return (
    <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" {...props} />
  );
}

/** Lifts everything inside it above the keyboard, for chat bars and pop-ups. */
export function KeyboardLift({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <KeyboardAvoidingView behavior="padding" className={className}>
      {children}
    </KeyboardAvoidingView>
  );
}
