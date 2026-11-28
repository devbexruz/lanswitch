import React from 'react';
import ProfilePage from '../page';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function ProfileIdPage() {
  return <ProfilePage />;
}
