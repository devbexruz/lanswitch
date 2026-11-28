'use client';

import React, { useState, useEffect } from 'react';
import { X, Bell, CheckCheck } from 'lucide-react';
import './NotificationsModal.css';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications?: any[];
  onMarkAsRead?: (id: number) => void;
  onMarkAllAsRead?: () => void;
}

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Hozirgina';
  if (minutes < 60) return `${minutes} daqiqa oldin`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} soat oldin`;
  const days = Math.floor(hours / 24);
  return `${days} kun oldin`;
};

export default function NotificationsModal({
  isOpen,
  onClose,
  notifications: initialNotifications,
  onMarkAsRead,
  onMarkAllAsRead
}: NotificationsModalProps) {
  const [items, setItems] = useState<any[]>(initialNotifications || []);

  useEffect(() => {
    if (initialNotifications) {
      setItems(initialNotifications);
    } else if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, initialNotifications]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notification');
      if (res.ok) {
        const data = await res.json();
        setItems(data || []);
      }
    } catch {}
  };

  const handleMarkAll = async () => {
    if (onMarkAllAsRead) {
      onMarkAllAsRead();
    }
    setItems(items.map(it => ({ ...it, isRead: true })));
  };

  const handleMarkOne = async (id: number) => {
    if (onMarkAsRead) {
      onMarkAsRead(id);
    }
    setItems(items.map(it => it.id === id ? { ...it, isRead: true } : it));
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="dropdown-overlay fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      
      <div className="notifications-dropdown fixed right-4 top-16 z-50 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-slide-down">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Bildirishnomalar</h3>
          </div>
          <button 
            className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline" 
            onClick={handleMarkAll}
          >
            Barchasi o'qildi
          </button>
        </div>
        
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-2">
          {items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Bildirishnomalar mavjud emas
            </div>
          ) : (
            items.map(notification => (
              <div 
                key={notification.id} 
                className={`p-3 rounded-2xl flex items-start gap-3 transition cursor-pointer ${
                  !notification.isRead ? 'bg-blue-50/60 dark:bg-blue-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
                onClick={() => !notification.isRead && handleMarkOne(notification.id)}
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 flex items-center justify-center text-xs shrink-0">
                  {notification.type === 'success' ? '✨' : '🔔'}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                    {notification.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                    {notification.message}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {formatTimeAgo(notification.createdAt)}
                  </span>
                </div>
                {!notification.isRead && (
                  <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-2" />
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
