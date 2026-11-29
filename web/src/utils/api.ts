import { parseTimeSpanToSeconds } from './timeUtils';

export const API_BASE = '/api';

export interface User {
  id: number;
  name: string;
  fullName?: string;
  email?: string;
  username?: string;
  avatarUrl?: string;
  profileImage?: string;
  role: 'User' | 'Admin' | 'Teacher' | 'Student';
  isPremium?: boolean;
  premiumPlanType?: 'Monthly' | 'Yearly';
  premiumExpiresAt?: string;
  subscribersCount?: number;
  followingCount?: number;
}

export interface Tag {
  id: number;
  name: string;
  usageCount: number;
  popularityScore: number;
}

export interface MediaItem {
  id: number;
  token?: string;
  title: string;
  description?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  sourceType: 'YouTube' | 'Upload';
  youtubeId?: string;
  level?: string; // A1, A2, B1, B2, C1, C2
  language?: string;
  durationalMinutes?: number;
  durationSeconds?: number;
  viewsCount?: number;
  likesCount?: number;
  createdAt: string;
  creatorUserId?: number | null;
  creatorName?: string;
  creatorAvatar?: string;
  isLikedByCurrentUser?: boolean;
  tags?: string[];
  playlists?: {
    playlistId: number;
    title: string;
    type: 'Serial' | 'Tutorial' | 'Playlist';
    orderIndex: number;
  }[];
}

export interface Gap {
  id: number;
  text: string;
  index: number;
  aiAnalysis?: string;
  aiGrammarContextIds?: number[];
}

export interface SubtitleWord {
  id?: number;
  text: string;
  translation?: string;
}

export interface SubtitleItem {
  id: number;
  mediaId: number;
  index: number;
  startTimeSeconds: number;
  endTimeSeconds: number;
  text: string;
  translation?: string;
  gaps?: Gap[];
  words?: SubtitleWord[];
}

export interface PlaylistItemDto {
  id: number;
  mediaId: number;
  orderIndex: number;
  addedAt: string;
  media: MediaItem;
}

export interface PlaylistDto {
  id: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  type: 'Serial' | 'Tutorial' | 'Playlist';
  isPublic: boolean;
  itemCount: number;
  creatorUserId: number;
  creatorName?: string;
  creatorAvatar?: string;
  createdAt: string;
  items?: PlaylistItemDto[];
}

export interface UploadQuotaDto {
  isPremium: boolean;
  planName: string;
  todayUploads: number;
  dailyLimit: number;
  monthlyUploads: number;
  monthlyLimit: number;
  remainingDaily: number;
  remainingMonthly: number;
  maxDurationMinutes: number;
  maxFileSizeMb: number;
  canUpload: boolean;
}

export interface SearchSceneMatch {
  subtitleId: number;
  timestampSeconds: number;
  formattedTime: string;
  text: string;
  translation?: string;
}

export interface SearchResultItem {
  media: MediaItem;
  score: number;
  matchType: 'Keyword' | 'Tag' | 'Vector' | 'Hybrid';
  sceneMatches?: SearchSceneMatch[];
}

export interface YouTubeSearchItem {
  id: string;
  title: string;
  channel: string;
  durationFormatted?: string;
  durationSeconds: number;
  viewsText?: string;
  thumbnailUrl: string;
  existingToken?: string;
  existingMediaId?: number;
}

export interface WordTranslationResult {
  word: string;
  translation: string;
  partOfSpeech?: string;
  definitions?: string[];
  examples?: string[];
  audioUrl?: string;
  isSaved?: boolean;
}

export interface SavedWordItem {
  id: number;
  word: string;
  translation: string;
  exampleSentence?: string;
  level?: string;
  savedAt: string;
}

export interface MediaChatMessage {
  id?: number;
  role: 'User' | 'AI';
  content: string;
  createdAt?: string;
}

// Token helper
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token') || localStorage.getItem('lanswitch_token') || localStorage.getItem('access_token');
}

export function setAuthToken(token: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('token', token);
  localStorage.setItem('lanswitch_token', token);
}

export function removeAuthToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('lanswitch_token');
  localStorage.removeItem('access_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    let errorMsg = `Xatolik: ${res.status}`;
    try {
      const errJson = await res.json();
      errorMsg = errJson.message || errJson.error || errorMsg;
    } catch {}
    throw new Error(errorMsg);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return await res.json();
}

export const api = {
  // Auth
  async magicLogin(token: string): Promise<{ accessToken: string; user: User }> {
    const res = await request<any>('/auth/magic-login', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
    return {
      accessToken: res.accessToken,
      user: {
        ...res.user,
        name: res.user?.name || res.user?.fullName || 'Foydalanuvchi',
        avatarUrl: res.user?.avatarUrl || res.user?.profileImage,
      }
    };
  },

  async demoLogin(userId = 3, role = 'Student'): Promise<{ accessToken: string; user: User }> {
    const res = await request<any>('/auth/telegram-auto-login', {
      method: 'POST',
      body: JSON.stringify({ userId, role })
    });
    return {
      accessToken: res.accessToken,
      user: {
        ...res.user,
        name: res.user?.name || res.user?.fullName || 'Foydalanuvchi',
        avatarUrl: res.user?.avatarUrl || res.user?.profileImage,
      }
    };
  },

  async login(payload: { email?: string; username?: string; password: string }): Promise<{ token: string; user: User }> {
    return await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async register(payload: { name: string; email?: string; username?: string; password: string }): Promise<{ token: string; user: User }> {
    return await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async loginWithTelegram(initData: string): Promise<{ token: string; user: User }> {
    const res = await request<any>('/auth/telegram-auto-login', {
      method: 'POST',
      body: JSON.stringify({ initData })
    });
    return {
      token: res.accessToken,
      user: {
        ...res.user,
        name: res.user?.name || res.user?.fullName || 'Foydalanuvchi',
        avatarUrl: res.user?.avatarUrl || res.user?.profileImage,
      }
    };
  },

  async getMe(): Promise<User> {
    try {
      const raw = await request<any>('/auth/me');
      return {
        ...raw,
        name: raw.name || raw.fullName || 'Foydalanuvchi',
        avatarUrl: raw.avatarUrl || raw.profileImage,
      };
    } catch {
      const raw = await request<any>('/users/me');
      return {
        ...raw,
        name: raw.name || raw.fullName || 'Foydalanuvchi',
        avatarUrl: raw.avatarUrl || raw.profileImage,
      };
    }
  },

  // Media
  async getMediaList(params?: {
    search?: string;
    level?: string;
    language?: string;
    tag?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: MediaItem[]; totalCount: number }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.level) query.set('level', params.level);
    if (params?.language) query.set('language', params.language);
    if (params?.tag) query.set('tag', params.tag);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.pageSize) query.set('pageSize', params.pageSize.toString());

    const res = await request<any>(`/media?${query.toString()}`);
    const rawList: any[] = Array.isArray(res) ? res : (res.items || []);
    const items: MediaItem[] = rawList.map(m => ({
      ...m,
      creatorName: m.creatorFullName || m.creatorName,
      creatorAvatar: m.creatorAvatarUrl || m.creatorAvatar,
      youtubeId: m.youTubeVideoId || m.youtubeId,
      thumbnailUrl: m.thumbnailUrl || (m.youTubeVideoId ? `https://i.ytimg.com/vi/${m.youTubeVideoId}/hqdefault.jpg` : undefined)
    }));

    return {
      items,
      totalCount: Array.isArray(res) ? res.length : (res.totalCount || items.length)
    };
  },

  async getMedia(id: number | string): Promise<MediaItem> {
    const m: any = await request(`/media/${id}`);
    return {
      ...m,
      creatorName: m.creatorFullName || m.creatorName,
      creatorAvatar: m.creatorAvatarUrl || m.creatorAvatar,
      youtubeId: m.youTubeVideoId || m.youtubeId,
      thumbnailUrl: m.thumbnailUrl || (m.youTubeVideoId ? `https://i.ytimg.com/vi/${m.youTubeVideoId}/hqdefault.jpg` : undefined)
    };
  },

  async importYoutube(payload: {
    url: string;
    level?: string;
    language?: string;
    customTags?: string[];
  }): Promise<MediaItem> {
    return await request('/media/youtube', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async likeMedia(id: number): Promise<{ likesCount: number; isLiked: boolean }> {
    return await request(`/media/${id}/like`, {
      method: 'POST'
    });
  },

  async deleteMedia(id: number): Promise<void> {
    return await request(`/media/${id}`, {
      method: 'DELETE'
    });
  },

  // Subtitles
  async getSubtitles(mediaId: number | string): Promise<SubtitleItem[]> {
    const raw: any[] = await request(`/subtitle?mediaId=${mediaId}`);
    return (raw || []).map(s => ({
      id: s.id,
      mediaId: s.mediaId,
      index: s.index,
      startTimeSeconds: typeof s.startTime === 'string' ? parseTimeSpanToSeconds(s.startTime) : (s.startTimeSeconds || 0),
      endTimeSeconds: typeof s.endTime === 'string' ? parseTimeSpanToSeconds(s.endTime) : (s.endTimeSeconds || 0),
      text: s.text,
      translation: s.translation,
      gaps: s.gaps || [],
      words: s.words || []
    }));
  },

  async analyzeSubtitle(subtitleId: number | string): Promise<any> {
    return await request(`/subtitle/${subtitleId}/analyze`, {
      method: 'POST'
    });
  },

  // Dictionary / Word Translation
  async translateWord(word: string, sourceLang = 'en', targetLang = 'uz'): Promise<WordTranslationResult> {
    return await request(`/word/translate?text=${encodeURIComponent(word)}&word=${encodeURIComponent(word)}&sourceLang=${sourceLang}&targetLang=${targetLang}`);
  },

  async translateSentence(text: string, sourceLang = 'en', targetLang = 'uz'): Promise<{ original?: string; translation: string }> {
    try {
      return await request(`/word/translate-sentence?text=${encodeURIComponent(text)}&sourceLang=${sourceLang}&targetLang=${targetLang}`);
    } catch {
      // Fallback to translateWord endpoint
      const res = await request<any>(`/word/translate?text=${encodeURIComponent(text)}&word=${encodeURIComponent(text)}&sourceLang=${sourceLang}&targetLang=${targetLang}`);
      return { original: text, translation: res.translation };
    }
  },

  async saveWord(payload: { word: string; translation: string; exampleSentence?: string; level?: string }): Promise<SavedWordItem> {
    return await request('/word/save', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getSavedWords(): Promise<SavedWordItem[]> {
    return await request('/word/saved');
  },

  async deleteSavedWord(id: number): Promise<void> {
    return await request(`/word/${id}`, {
      method: 'DELETE'
    });
  },

  // Playlists (Serials, Tutorials, Playlists)
  async getPlaylists(params?: {
    type?: 'Serial' | 'Tutorial' | 'Playlist';
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: PlaylistDto[]; totalCount: number }> {
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.pageSize) query.set('pageSize', params.pageSize.toString());

    const res: any = await request(`/playlists?${query.toString()}`);
    const rawList: any[] = Array.isArray(res) ? res : (res.items || []);
    const items: PlaylistDto[] = rawList.map(p => ({
      ...p,
      creatorName: p.creatorFullName || p.creatorName,
      creatorAvatar: p.creatorAvatarUrl || p.creatorAvatar
    }));

    return {
      items,
      totalCount: Array.isArray(res) ? res.length : (res.totalCount || items.length)
    };
  },

  async getPlaylist(id: number | string): Promise<PlaylistDto> {
    const res: any = await request(`/playlists/${id}`);
    return {
      ...res,
      creatorName: res.creatorFullName || res.creatorName,
      creatorAvatar: res.creatorAvatarUrl || res.creatorAvatar,
      items: (res.items || []).map((i: any) => ({
        ...i,
        media: i.media ? {
          ...i.media,
          token: i.media.token,
          creatorName: i.media.creatorFullName || i.media.creatorName,
          youtubeId: i.media.youTubeVideoId || i.media.youtubeId,
          thumbnailUrl: i.media.thumbnailUrl || (i.media.youTubeVideoId ? `https://i.ytimg.com/vi/${i.media.youTubeVideoId}/hqdefault.jpg` : undefined)
        } : null
      }))
    };
  },

  async createPlaylist(payload: {
    title: string;
    description?: string;
    type: 'Serial' | 'Tutorial' | 'Playlist';
    isPublic?: boolean;
    thumbnailUrl?: string;
  }): Promise<PlaylistDto> {
    return await request('/playlists', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addPlaylistItem(playlistId: number, mediaId: number): Promise<void> {
    return await request(`/playlists/${playlistId}/items`, {
      method: 'POST',
      body: JSON.stringify({ mediaId })
    });
  },

  async removePlaylistItem(playlistId: number, mediaId: number): Promise<void> {
    return await request(`/playlists/${playlistId}/items/${mediaId}`, {
      method: 'DELETE'
    });
  },

  // Profiles & Creators
  async getUserProfile(userId: number | string): Promise<User> {
    return await request(`/profiles/${userId}`);
  },

  async getUserMedia(userId: number | string): Promise<MediaItem[]> {
    return await request(`/profiles/${userId}/media`);
  },

  async getUserPlaylists(userId: number | string): Promise<PlaylistDto[]> {
    return await request(`/profiles/${userId}/playlists`);
  },

  async followUser(userId: number): Promise<{ isFollowing: boolean; subscribersCount: number }> {
    return await request(`/profiles/${userId}/follow`, {
      method: 'POST'
    });
  },

  async getUploadQuota(): Promise<UploadQuotaDto> {
    return await request('/profiles/me/quota');
  },

  // Search & Trending Tags
  async search(params: {
    q?: string;
    level?: string;
    tag?: string;
    language?: string;
    useVector?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<{ results: SearchResultItem[]; totalCount: number }> {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.level) query.set('level', params.level);
    if (params.tag) query.set('tag', params.tag);
    if (params.language) query.set('language', params.language);
    if (params.useVector !== undefined) query.set('useVector', params.useVector.toString());
    if (params.page) query.set('page', params.page.toString());
    if (params.pageSize) query.set('pageSize', params.pageSize.toString());

    const raw: any = await request(`/search?${query.toString()}`);
    const rawList: any[] = Array.isArray(raw) ? raw : (raw.results || []);

    const results: SearchResultItem[] = rawList.map((r: any) => {
      if (r.media) return r;

      const media: MediaItem = {
        id: r.mediaId || r.id,
        token: r.token,
        title: r.title,
        description: r.description,
        sourceType: r.sourceType || 'YouTube',
        creatorUserId: r.creatorUserId,
        creatorName: r.creatorFullName || r.creatorName,
        creatorAvatar: r.creatorAvatarUrl || r.creatorAvatar,
        youtubeId: r.youTubeVideoId || r.youtubeId,
        thumbnailUrl: r.thumbnailUrl || (r.youTubeVideoId ? `https://i.ytimg.com/vi/${r.youTubeVideoId}/hqdefault.jpg` : undefined),
        level: r.level,
        durationSeconds: r.durationSeconds,
        durationalMinutes: r.durationalMinutes || (r.durationSeconds ? Math.round(r.durationSeconds / 60) : undefined),
        viewsCount: r.viewsCount,
        likesCount: r.likesCount,
        tags: r.tags,
        createdAt: r.createdAt || new Date().toISOString()
      };

      const matchType = (r.keywordScore > 0 && r.vectorScore > 0) ? 'Hybrid' : (r.keywordScore > 0 ? 'Keyword' : 'Vector');
      const sceneMatches: SearchSceneMatch[] = r.matchedScene ? [{
        subtitleId: r.matchedScene.chunkId,
        timestampSeconds: r.matchedScene.startSeconds,
        formattedTime: typeof r.matchedScene.startTime === 'string' ? r.matchedScene.startTime.substring(0, 8) : '00:00:00',
        text: r.matchedScene.snippetText
      }] : [];

      return {
        media,
        score: r.finalSearchScore || r.score || 0,
        matchType,
        sceneMatches
      };
    });

    return {
      results,
      totalCount: raw.totalCount || results.length
    };
  },

  async getTrendingTags(): Promise<Tag[]> {
    return await request('/search/tags/trending');
  },

  async searchYouTube(q: string, limit = 25): Promise<YouTubeSearchItem[]> {
    return await request(`/search/youtube?q=${encodeURIComponent(q)}&limit=${limit}`);
  },

  async importFromYouTube(urlOrId: string, customTitle?: string, playlistId?: number): Promise<MediaItem> {
    return await request('/search/youtube/import', {
      method: 'POST',
      body: JSON.stringify({ urlOrId, customTitle, playlistId })
    });
  },

  // Media AI Chat
  async sendMediaChat(payload: {
    mediaId: number;
    message: string;
    subtitleId?: number;
    sessionId?: number;
  }): Promise<{ response: string; mediaId?: number }> {
    return await request('/mediachat', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getMediaChatHistory(mediaId: number | string): Promise<MediaChatMessage[]> {
    try {
      const msgs = await request<any[]>(`/mediachat/media/${mediaId}`);
      if (Array.isArray(msgs)) {
        return msgs.map(m => ({
          id: m.id,
          role: m.role === 'AI' || m.role === 'Model' ? 'AI' : 'User',
          content: m.content || '',
          createdAt: m.createdAt
        }));
      }
      return [];
    } catch {
      return [];
    }
  },

  // Watch History
  async saveWatchHistory(payload: {
    mediaId: number;
    lastPositionSeconds: number;
    isCompleted?: boolean;
  }): Promise<void> {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`lanswitch_progress_${payload.mediaId}`, String(payload.lastPositionSeconds));
      }
      return await request('/watchhistory', {
        method: 'POST',
        body: JSON.stringify({
          mediaId: payload.mediaId,
          lastPositionSeconds: payload.lastPositionSeconds,
          currentTimeSeconds: payload.lastPositionSeconds,
          isCompleted: payload.isCompleted
        })
      });
    } catch {}
  },

  async getMediaProgress(mediaId: number | string): Promise<{
    currentTimeSeconds: number;
    progressPercentage: number;
    isCompleted?: boolean;
    durationSeconds?: number;
  }> {
    try {
      const localVal = this.getLocalProgress(mediaId);
      const res = await request<any>(`/watchhistory/media/${mediaId}`);
      if (res && typeof res.currentTimeSeconds === 'number' && res.currentTimeSeconds > 0) {
        return res;
      }
      return { currentTimeSeconds: localVal, progressPercentage: 0 };
    } catch {
      return { currentTimeSeconds: this.getLocalProgress(mediaId), progressPercentage: 0 };
    }
  },

  getLocalProgress(mediaId: number | string): number {
    if (typeof window === 'undefined') return 0;
    try {
      const val = localStorage.getItem(`lanswitch_progress_${mediaId}`);
      return val ? parseInt(val, 10) || 0 : 0;
    } catch {
      return 0;
    }
  },

  async getWatchHistory(): Promise<{ items: any[] }> {
    try {
      return await request('/watchhistory');
    } catch {
      return { items: [] };
    }
  },

  // Upload
  async uploadVideo(formData: FormData): Promise<MediaItem> {
    return await request('/upload/video', {
      method: 'POST',
      body: formData
    });
  },

  async uploadImage(formData: FormData): Promise<{ url: string }> {
    return await request('/upload/image', {
      method: 'POST',
      body: formData
    });
  }
};
