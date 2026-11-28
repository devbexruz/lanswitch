'use client';

import React, { useState } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import UploadModal from './UploadModal';
import AuthModal from './AuthModal';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarExpanded(!isSidebarExpanded);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header 
        isSidebarExpanded={isSidebarExpanded}
        toggleSidebar={toggleSidebar}
        openUploadModal={() => setIsUploadOpen(true)}
      />

      <div className="flex-1 flex w-full">
        <Sidebar 
          isExpanded={isSidebarExpanded}
          toggleSidebar={toggleSidebar}
        />

        <main className="flex-1 min-w-0 pb-20 md:pb-8">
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
