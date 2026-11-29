import React, { Suspense } from 'react';
import { PlayerContent } from '../player/page';

export default function VideoPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      }
    >
      <PlayerContent />
    </Suspense>
  );
}
