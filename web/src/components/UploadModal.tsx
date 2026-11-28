'use client';

import React, { useState, useEffect } from 'react';
import { api, UploadQuotaDto } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import YouTubeIcon from './YouTubeIcon';
import { Upload, Film, Sparkles, CheckCircle2, AlertCircle, X } from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function UploadModal({ isOpen, onClose, onSuccess }: UploadModalProps) {
  const { user, requireAuth } = useAuth();
  const [activeTab, setActiveTab] = useState<'youtube' | 'file'>('youtube');
  
  // YouTube Form
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [ytLevel, setYtLevel] = useState('B1');
  const [ytLanguage, setYtLanguage] = useState('English');
  const [ytTags, setYtTags] = useState('english, education, listening');
  const [isYtSubmitting, setIsYtSubmitting] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // File Upload Form
  const [file, setFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState('');
  const [fileDescription, setFileDescription] = useState('');
  const [fileLevel, setFileLevel] = useState('B1');
  const [fileLanguage, setFileLanguage] = useState('English');
  const [fileTags, setFileTags] = useState('video, study');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileError, setFileError] = useState<string | null>(null);

  // Quota info
  const [quota, setQuota] = useState<UploadQuotaDto | null>(null);
  const [isLoadingQuota, setIsLoadingQuota] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      loadQuota();
    }
  }, [isOpen, user]);

  const loadQuota = async () => {
    try {
      setIsLoadingQuota(true);
      const q = await api.getUploadQuota();
      setQuota(q);
    } catch (e) {
      console.warn('Quota load error:', e);
    } finally {
      setIsLoadingQuota(false);
    }
  };

  if (!isOpen) return null;

  const handleYoutubeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setYtError(null);
    if (!youtubeUrl.trim()) {
      setYtError('Iltimos, YouTube video havolasini kiriting');
      return;
    }

    try {
      setIsYtSubmitting(true);
      const tags = ytTags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
      await api.importYoutube({
        url: youtubeUrl.trim(),
        level: ytLevel,
        language: ytLanguage,
        customTags: tags
      });
      setYoutubeUrl('');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setYtError(err.message || 'YouTube videoni yuklashda xatolik yuz berdi');
    } finally {
      setIsYtSubmitting(false);
    }
  };

  const handleFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFileError(null);

    if (!user) {
      requireAuth(() => {});
      return;
    }

    if (!file) {
      setFileError('Iltimos, video faylni tanlang');
      return;
    }

    if (!fileTitle.trim()) {
      setFileError('Iltimos, video nomini kiriting');
      return;
    }

    // Quota validation
    if (quota && !quota.canUpload) {
      setFileError(`Kunlik (${quota.todayUploads}/${quota.dailyLimit}) yoki oylik (${quota.monthlyUploads}/${quota.monthlyLimit}) yuklash limitingiz tugagan. Creator Premium ga o'ting!`);
      return;
    }

    const maxBytes = (quota ? quota.maxFileSizeMb : 500) * 1024 * 1024;
    if (file.size > maxBytes) {
      setFileError(`Fayl hajmi ruxsat etilgan ${quota ? quota.maxFileSizeMb : 500} MB dan oshmasligi lozim`);
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(20);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', fileTitle);
      formData.append('description', fileDescription);
      formData.append('level', fileLevel);
      formData.append('language', fileLanguage);
      formData.append('tags', fileTags);

      await api.uploadVideo(formData);
      setUploadProgress(100);

      setTimeout(() => {
        setFile(null);
        setFileTitle('');
        setFileDescription('');
        if (onSuccess) onSuccess();
        onClose();
      }, 500);
    } catch (err: any) {
      setFileError(err.message || 'Video yuklashda xatolik yuz berdi');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Video Qo'shish</h2>
              <p className="text-xs text-slate-500">YouTube orqali bepul import yoki shaxsiy video yuklash</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 px-6 pt-2">
          <button
            onClick={() => setActiveTab('youtube')}
            className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm border-b-2 transition ${
              activeTab === 'youtube'
                ? 'border-red-500 text-red-600 dark:text-red-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <YouTubeIcon className="w-4 h-4 text-red-500" />
            YouTube Havola (Cheksiz & Bepul)
          </button>

          <button
            onClick={() => setActiveTab('file')}
            className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm border-b-2 transition ${
              activeTab === 'file'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Upload className="w-4 h-4 text-blue-600" />
            Video Fayl Yuklash
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {activeTab === 'youtube' ? (
            <form onSubmit={handleYoutubeSubmit} className="space-y-4">
              <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 p-4 rounded-2xl flex items-start gap-3">
                <YouTubeIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
                  YouTube videolarini qo'shish butunlay <strong>bepul</strong> va hech qanday limitga ega emas! Tizim avtomatik ravishda videoni tahlil qilib, taglar va subtitrlarni bog'laydi.
                </div>
              </div>

              {ytError && (
                <div className="p-3 rounded-xl bg-red-100 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{ytError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  YouTube Video Havolasi (URL)
                </label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Daraja (CEFR Level)
                  </label>
                  <select
                    value={ytLevel}
                    onChange={(e) => setYtLevel(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="A1">A1 - Beginner</option>
                    <option value="A2">A2 - Elementary</option>
                    <option value="B1">B1 - Intermediate</option>
                    <option value="B2">B2 - Upper-Intermediate</option>
                    <option value="C1">C1 - Advanced</option>
                    <option value="C2">C2 - Proficiency</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Til
                  </label>
                  <select
                    value={ytLanguage}
                    onChange={(e) => setYtLanguage(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="English">Ingliz tili (English)</option>
                    <option value="Russian">Rus tili (Русский)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Taglar (vergul bilan ajrating)
                </label>
                <input
                  type="text"
                  placeholder="podcast, grammar, ielts, travel"
                  value={ytTags}
                  onChange={(e) => setYtTags(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isYtSubmitting}
                  className="px-6 py-3 rounded-full text-sm font-bold bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 transition disabled:opacity-50"
                >
                  {isYtSubmitting ? 'Import qilinmoqda...' : 'YouTube Videoni Saqlash'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleFileSubmit} className="space-y-4">
              {/* Quota Banner */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                    <Sparkles className="w-4 h-4" />
                    {quota?.isPremium ? 'Creator Premium Rejimi' : 'Bepul Yuklash Rejimi'}
                  </span>
                  <span className="text-slate-500">
                    Kunlik: {quota ? `${quota.todayUploads}/${quota.dailyLimit}` : '0/1'} | Oylik: {quota ? `${quota.monthlyUploads}/${quota.monthlyLimit}` : '0/5'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 leading-normal">
                  {quota?.isPremium ? (
                    'Sizda 60 tagacha oylik video, 1GB hajmgacha limit mavjud.'
                  ) : (
                    'Bepul rejimda: Kuniga 1 ta, 1 oyda 5 ta video, maksimal 30 minut va 500 MB gacha ruxsat beriladi. Ko\'proq yuklash uchun Creator Premium mavjud.'
                  )}
                </div>
              </div>

              {fileError && (
                <div className="p-3 rounded-xl bg-red-100 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}

              {/* File selector */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Video fayli (.mp4, .webm)
                </label>
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-blue-500 transition cursor-pointer relative">
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  {file ? (
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-blue-600">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-8 h-8 mx-auto text-slate-400" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        Faylni tanlash uchun bosing yoki shu yerga tashlang
                      </p>
                      <p className="text-xs text-slate-400">
                        Maksimal {quota ? quota.maxFileSizeMb : 500} MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Video nomi
                </label>
                <input
                  type="text"
                  placeholder="Misol: Real English Speaking with Subtitles"
                  value={fileTitle}
                  onChange={(e) => setFileTitle(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tavsif (Description)
                </label>
                <textarea
                  rows={2}
                  placeholder="Video haqida qisqacha ma'lumot..."
                  value={fileDescription}
                  onChange={(e) => setFileDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Daraja (CEFR Level)
                  </label>
                  <select
                    value={fileLevel}
                    onChange={(e) => setFileLevel(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="A1">A1 - Beginner</option>
                    <option value="A2">A2 - Elementary</option>
                    <option value="B1">B1 - Intermediate</option>
                    <option value="B2">B2 - Upper-Intermediate</option>
                    <option value="C1">C1 - Advanced</option>
                    <option value="C2">C2 - Proficiency</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Til
                  </label>
                  <select
                    value={fileLanguage}
                    onChange={(e) => setFileLanguage(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="English">Ingliz tili (English)</option>
                    <option value="Russian">Rus tili (Русский)</option>
                  </select>
                </div>
              </div>

              {isUploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Serverga yuklanmoqda...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div 
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-6 py-3 rounded-full text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 transition disabled:opacity-50"
                >
                  {isUploading ? 'Yuklanmoqda...' : 'Videoni Yuklash'}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
