'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface ErrorScreenProps {
  statusCode?: number | string;
  title?: string;
  message?: string;
  actionText?: string;
  actionHref?: string;
  showHomeButton?: boolean;
}

export default function ErrorScreen({
  statusCode = 404,
  title = "Sahifa topilmadi",
  message = "Kechirasiz, siz murojaat qilgan havola mavjud emas, o'chirilgan yoki manzili noto'g'ri kiritilgan.",
  actionText = "Bosh sahifaga qaytish",
  actionHref = "/",
  showHomeButton = true,
}: ErrorScreenProps) {
  const is404 = statusCode === 404 || statusCode === '404';

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-12 text-center select-none">
      {/* Brand Badge */}
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-6 shadow-sm">
        <Image src="/favicon.svg" alt="Lanswitch" width={18} height={18} className="w-4 h-4" />
        <span>Lanswitch Xatolik Markazi</span>
      </div>

      {/* Big Status Number */}
      <div className="relative mb-6">
        <span className="text-8xl sm:text-9xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400 drop-shadow-sm">
          {statusCode}
        </span>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-24 h-1.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-full opacity-60" />
      </div>

      {/* Title */}
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-3">
        {title}
      </h1>

      {/* Description */}
      <p className="max-w-md text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
        {message}
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {showHomeButton && (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span>{actionText}</span>
          </Link>
        )}

        <Link
          href="/search"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium text-sm transition-all active:scale-95 border border-gray-200 dark:border-gray-700"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span>Videolarni qidirish</span>
        </Link>
      </div>

      {/* Helpful Hint */}
      <div className="mt-12 text-xs text-gray-500 dark:text-gray-500">
        Agar havola Telegram botdan olingan bo'lsa, botga yangi havola yuborib qayta urinib ko'ring.
      </div>
    </div>
  );
}
