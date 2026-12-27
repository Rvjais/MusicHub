import React from 'react';
import { ChatInboxList } from '@/components/ChatInboxList';
import { tr } from '@/lib/i18n';

export default function ArtistMessagesScreen() {
  return <ChatInboxList title={tr('Client Messages')} />;
}
