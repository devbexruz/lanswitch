import React from 'react';
import PlaylistDetailPage from '../detail/page';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function PlaylistIdPage() {
  return <PlaylistDetailPage />;
}
