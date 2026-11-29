export interface MediaStatusInfo {
  label: string;
  badgeClass: string;
  icon: string;
}

export function getMediaStatus(media: {
  isFilm?: boolean;
  playlists?: any[];
  title?: string;
  tags?: any[];
  sourceType?: string;
}): MediaStatusInfo {
  // 1. Explicit Film flag
  if (media.isFilm) {
    return {
      label: 'Kino',
      badgeClass: 'bg-emerald-600 text-white',
      icon: '🎬'
    };
  }

  // 2. Serial playlist link
  if (media.playlists?.some(p => p.type === 'Serial' || p.playlist?.type === 'Serial')) {
    return {
      label: 'Serial',
      badgeClass: 'bg-purple-600 text-white',
      icon: '📺'
    };
  }

  // 3. Tutorial / Course playlist link
  if (media.playlists?.some(p => p.type === 'Tutorial' || p.playlist?.type === 'Tutorial')) {
    return {
      label: 'Darslik',
      badgeClass: 'bg-blue-600 text-white',
      icon: '🎓'
    };
  }

  const titleLower = (media.title || '').toLowerCase();
  const rawTags = media.tags || [];
  const tagsLower = rawTags.map(t => (typeof t === 'string' ? t : t?.name || '').toLowerCase());

  // 4. Podcast
  if (titleLower.includes('podcast') || tagsLower.includes('podcast')) {
    return {
      label: 'Podcast',
      badgeClass: 'bg-amber-600 text-white',
      icon: '🎙️'
    };
  }

  // 5. Course / Tutorial keywords
  if (
    titleLower.includes('course') ||
    titleLower.includes('tutorial') ||
    titleLower.includes('dars') ||
    tagsLower.includes('tutorial') ||
    tagsLower.includes('education') ||
    tagsLower.includes('machine learning')
  ) {
    return {
      label: 'Darslik',
      badgeClass: 'bg-blue-600 text-white',
      icon: '🎓'
    };
  }

  // 6. Music / Audio
  if (
    titleLower.includes('official music video') ||
    titleLower.includes('official video') ||
    titleLower.includes('music video') ||
    titleLower.includes('lyric video') ||
    titleLower.includes('audio') ||
    tagsLower.includes('music')
  ) {
    return {
      label: 'Musiqa',
      badgeClass: 'bg-rose-600 text-white',
      icon: '🎵'
    };
  }

  // 7. Default to Kino (Movie) for general media
  return {
    label: 'Kino',
    badgeClass: 'bg-emerald-600 text-white',
    icon: '🎬'
  };
}
