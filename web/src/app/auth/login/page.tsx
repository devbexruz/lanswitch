'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../utils/api';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

function MagicLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Telegram orqali tizimga kirilmoqda...');
  const [userName, setUserName] = useState('');
  const hasExecutedRef = useRef(false);

  useEffect(() => {
    const token = searchParams.get('token');
    const redirectUrl = searchParams.get('redirect') || '/';

    if (!token) {
      setStatus('error');
      setMessage('Kirish tokeni topilmadi yoki havola eskirgan.');
      return;
    }

    if (hasExecutedRef.current) return;
    hasExecutedRef.current = true;

    const performLogin = async () => {
      try {
        const res = await api.magicLogin(token);
        if (res.accessToken && res.user) {
          setStatus('success');
          const name = res.user.name || res.user.fullName || 'Foydalanuvchi';
          setUserName(name);
          setMessage(`Xush kelibsiz, ${name}!`);

          // Update AuthContext & localStorage
          login(res.accessToken, res.user);

          setTimeout(() => {
            router.replace(redirectUrl);
          }, 1200);
        } else {
          setStatus('error');
          setMessage('Token yaroqsiz yoki muddati tugagan.');
        }
      } catch (err: any) {
        setStatus('error');
        setMessage(err.message || 'Kirishda xatolik yuz berdi. Iltimos qaytadan urining.');
      }
    };

    performLogin();
  }, [searchParams, router, login]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-8 text-center shadow-2xl space-y-6 animate-fadeIn">
        
        {/* Status Icon */}
        <div className="flex justify-center">
          {status === 'loading' && (
            <div className="w-16 h-16 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          )}
          {status === 'success' && (
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>
          )}
          {status === 'error' && (
            <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center">
              <AlertCircle className="w-8 h-8" />
            </div>
          )}
        </div>

        {/* Status Title & Message */}
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-black text-white">
            {status === 'loading' && 'Tizimga Kirish...'}
            {status === 'success' && `Salom, ${userName}!`}
            {status === 'error' && 'Kirishda Xatolik'}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {message}
          </p>
        </div>

        {/* Action Button */}
        {status === 'success' && (
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition shadow-lg shadow-blue-600/30"
            >
              <span>Platformaga O'tish</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-3 pt-2">
            <a
              href="https://t.me/lanswitchbot?start=login"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition shadow-lg shadow-blue-600/30"
            >
              <span>Qaytadan Telegram orqali kirish</span>
            </a>
            <Link
              href="/"
              className="block text-xs font-semibold text-slate-400 hover:text-white transition"
            >
              Bosh sahifaga qaytish
            </Link>
          </div>
        )}

      </div>
    </div>
  );
}

export default function MagicLoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        Yuklanmoqda...
      </div>
    }>
      <MagicLoginContent />
    </Suspense>
  );
}
