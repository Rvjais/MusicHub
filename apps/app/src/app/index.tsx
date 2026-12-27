import { Redirect } from 'expo-router';
import React from 'react';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';

export default function IndexGate() {
  const { loading, profile } = useShowWale();

  if (loading) {
    return <BrandedLoader label={tr('Loading Punjab artist booking studio…')} />;
  }

  if (profile?.role === 'artist') {
    return <Redirect href="/performer" />;
  }

  if (profile?.role === 'manager') {
    return <Redirect href="/manager" />;
  }

  return <Redirect href="/login" />;
}
