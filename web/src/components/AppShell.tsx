'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Header from './Header';
import Sidebar from './Sidebar';
import UploadModal from './UploadModal';
import AuthModal from './AuthModal';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isVideoPage = pathname?.startsWith('/video') || pathname?.startsWith('/player');

  // Desktop sidebar in flex flow (only for non-video pages, defaults to true)
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  // Slide-over drawer (for video pages, or mobile screens, defaults to false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [isUploadOpen, setIsUploadOpen] = useState(false);

  // Close overlay drawer on route navigation
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  const toggleSidebar = () => {
    if (typeof window !== 'undefined' && (window.innerWidth < 1024 || isVideoPage)) {
      setIsDrawerOpen(prev => !prev);
    } else {
      setIsSidebarExpanded(prev => !prev);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header 
        isSidebarExpanded={isVideoPage ? isDrawerOpen : isSidebarExpanded}
        toggleSidebar={toggleSidebar}
        openUploadModal={() => setIsUploadOpen(true)}
      />

      <div className="flex-1 flex w-full">
        <Sidebar 
          isExpanded={isSidebarExpanded}
          isDrawerOpen={isDrawerOpen}
          isVideoPage={isVideoPage}
          toggleSidebar={toggleSidebar}
          closeDrawer={() => setIsDrawerOpen(false)}
        />

        <main className={`flex-1 min-w-0 ${isVideoPage ? 'pb-8 px-2 sm:px-4 lg:px-6' : 'pb-20 md:pb-8'}`}>
          {children}
        </main>
      </div>

      <UploadModal 
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
      />

      <AuthModal />
    </div>
  );
}
