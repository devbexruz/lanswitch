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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header 
        isSidebarExpanded={isSidebarExpanded}
        toggleSidebar={toggleSidebar}
        openUploadModal={() => setIsUploadOpen(true)}
      />

      <div className="flex-1 flex">
        <Sidebar 
          isExpanded={isSidebarExpanded}
          toggleSidebar={toggleSidebar}
        />

        <main 
          className={`flex-1 transition-all duration-300 min-h-[calc(100vh-3.5rem)] overflow-x-hidden ${
            isSidebarExpanded ? 'lg:ml-64 ml-0' : 'lg:ml-20 ml-0'
          }`}
        >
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
