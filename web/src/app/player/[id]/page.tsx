import React from 'react';
import PlayerPage from '../page';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function PlayerIdPage() {
  return <PlayerPage />;
}
