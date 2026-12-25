import React from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';

/** Browsers already keep the focused field in view. */
export function KeyboardProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function FormScrollView(props: ScrollViewProps) {
  return <ScrollView keyboardShouldPersistTaps="handled" {...props} />;
}

export function KeyboardLift({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <View className={className}>{children}</View>;
}
