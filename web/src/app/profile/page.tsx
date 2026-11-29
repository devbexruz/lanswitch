'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, User, MediaItem, PlaylistDto, UploadQuotaDto } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { 
  User as UserIcon, 
  Upload, 
  Sparkles, 
  ListMusic, 
  GraduationCap, 
  Play, 
  Calendar, 
  CheckCircle2,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

function ProfileContent() {
  const searchParams = useSearchParams();
  const queryUserId = searchParams.get('id');

  const { user: currentUser, requireAuth } = useAuth();
  const isMe = !queryUserId || (currentUser && String(currentUser.id) === String(queryUserId));

  const [profile, setProfile] = useState<User | null>(null);
  const [quota, setQuota] = useState<UploadQuotaDto | null>(null);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistDto[]>([]);
  const [activeTab, setActiveTab] = useState<'videos' | 'tutorials' | 'playlists'>('videos');
  const [isLoading, setIsLoading] = useState(true);

  // Follow state
  const [isFollowing, setIsFollowing] = useState(false);
  const [subscribersCount, setSubscribersCount] = useState(0);

  useEffect(() => {
    loadProfileData();
  }, [queryUserId, currentUser]);

  const loadProfileData = async () => {
    try {
      setIsLoading(true);
      const targetId = isMe ? currentUser?.id : queryUserId;
      if (!targetId) {
        setIsLoading(false);
        return;
      }

      // 1. Fetch user info
      const u = isMe && currentUser ? currentUser : await api.getUserProfile(targetId);
      setProfile(u);
      setSubscribersCount(u.subscribersCount || 0);

      // 2. Fetch media & playlists
      const [media, lists] = await Promise.all([
        api.getUserMedia(targetId),
        api.getUserPlaylists(targetId)
      ]);
      setMediaList(media || []);
      setPlaylists(lists || []);

      // 3. If own profile, fetch upload quota
      if (isMe) {
        const q = await api.getUploadQuota();
        setQuota(q);
      }
    } catch (e) {
      console.warn('Profile load error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser) {
      requireAuth(() => {});
      return;
    }
    if (!profile) return;

    try {
      const res = await api.followUser(profile.id);
      setIsFollowing(res.isFollowing);
      setSubscribersCount(res.subscribersCount);
    } catch (e) {
      console.error(e);
    }
  };

  const tutorials = playlists.filter(p => p.type === 'Tutorial');
  const userPlaylists = playlists.filter(p => p.type === 'Playlist');

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Channel Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 overflow-hidden shrink-0">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                profile?.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>

            {/* Names & stats */}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {profile?.name || (isMe ? 'Mening Profilim' : 'Foydalanuvchi')}
                </h1>
                {profile?.isPremium && (
                  <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" /> Creator Premium
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                @{profile?.username || 'user'}
              </p>

              <div className="flex items-center gap-3 mt-2 text-xs font-semibold text-slate-500">
                <span>{subscribersCount} obunachilar</span>
                <span>•</span>
                <span>{profile?.followingCount || 0} obunada</span>
                <span>•</span>
                <span>{mediaList.length} ta video</span>
              </div>
            </div>
          </div>

          {/* Action button */}
          <div>
            {!isMe ? (
              <button
                onClick={handleFollowToggle}
                className={`px-6 py-2.5 rounded-full font-bold text-xs sm:text-sm transition shadow-sm ${
                  isFollowing
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isFollowing ? 'Obunadasiz' : 'Obuna bo\'lish'}
              </button>
            ) : (
              <Link
                href="/playlists"
                className="px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition inline-block"
              >
                To'plamlarni Boshqarish
              </Link>
            )}
          </div>
        </div>

        {/* Quota Card (If viewing own profile) */}
        {isMe && quota && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/60 border border-blue-100 dark:border-slate-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-blue-900 dark:text-blue-300">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Video Yuklash Kvotasi ({quota.isPremium ? 'Creator Premium' : 'Bepul Tarif'})</span>
              </div>

              {!quota.isPremium && (
                <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  Creator Premium: Yillik 29,000 so'm/oy | Oylik 44,000 so'm
                </div>
              )}
            </div>

            {/* Quota stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5 font-medium">Kunlik Limit</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {quota.todayUploads} / {quota.dailyLimit} ta
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5 font-medium">Oylik Limit</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {quota.monthlyUploads} / {quota.monthlyLimit} ta
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5 font-medium">Maksimal Davomiylik</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {quota.maxDurationMinutes} minut
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5 font-medium">Maksimal Fayl Hajmi</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {quota.maxFileSizeMb} MB
                </span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('videos')}
          className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition ${
            activeTab === 'videos'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Videolar ({mediaList.length})
        </button>

        <button
          onClick={() => setActiveTab('tutorials')}
          className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition ${
            activeTab === 'tutorials'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Darsliklar & Kurslar ({tutorials.length})
        </button>

        <button
          onClick={() => setActiveTab('playlists')}
          className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition ${
            activeTab === 'playlists'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Pleylistlar ({userPlaylists.length})
        </button>
      </div>

      {/* Tab Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="aspect-video bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : activeTab === 'videos' ? (
        mediaList.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
            <p className="text-xs text-slate-400">Hozircha yuklangan videolar mavjud emas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {mediaList.map((v) => (
              <Link
                key={v.id}
                href={`/video/${v.token || v.id}`}
                className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-xl transition"
              >
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <img
                    src={v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : '/placeholder_video.png')}
                    alt={v.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                    <Play className="w-5 h-5 fill-current" />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 transition">
                    {v.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                    <span>{v.viewsCount || 0} ko'rildi</span>
                    <span>•</span>
                    <span>{v.likesCount || 0} like</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : activeTab === 'tutorials' ? (
        tutorials.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
            <p className="text-xs text-slate-400">Darsliklar mavjud emas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {tutorials.map((p) => (
              <Link
                key={p.id}
                href={`/playlists/detail?id=${p.id}`}
                className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-xl transition"
              >
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <img
                    src={p.thumbnailUrl || '/placeholder_playlist.png'}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                    Darslik
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-blue-600 transition">
                    {p.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">{p.itemCount} ta dars</p>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : (
        userPlaylists.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
            <p className="text-xs text-slate-400">Pleylistlar mavjud emas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {userPlaylists.map((p) => (
              <Link
                key={p.id}
                href={`/playlists/detail?id=${p.id}`}
                className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-xl transition"
              >
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <img
                    src={p.thumbnailUrl || '/placeholder_playlist.png'}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                    Pleylist
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-blue-600 transition">
                    {p.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">{p.itemCount} ta video</p>
                </div>
              </Link>
            ))}
          </div>
        )
      )}

    </div>
  );
}

export default function ProfilePage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Profil yuklanmoqda...</div>}>
      <ProfileContent />
    </React.Suspense>
  );
}
