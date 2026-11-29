import React from 'react';
import VideoPage from '../page';

export function generateStaticParams() {
  return [{ token: '_' }];
}

export default function VideoTokenDynamicPage() {
  return <VideoPage />;
}
