'use client';

import React, { useState, useEffect } from 'react';
import { api, PlaylistDto } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { ListPlus, Check, Plus, X } from 'lucide-react';

interface AddToPlaylistModalProps {
  mediaId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function AddToPlaylistModal({ mediaId, isOpen, onClose }: AddToPlaylistModalProps) {
  const { user, requireAuth } = useAuth();
  const [playlists, setPlaylists] = useState<PlaylistDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addedIds, setAddedIds] = useState<number[]>([]);
  
  // New playlist form
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'Playlist' | 'Tutorial'>('Playlist');

  useEffect(() => {
    if (isOpen && user) {
      loadPlaylists();
    }
  }, [isOpen, user]);

  const loadPlaylists = async () => {
    try {
      setIsLoading(true);
      const res = await api.getPlaylists({ pageSize: 50 });
      // Filter user's own playlists
      const myPlaylists = res.items.filter(p => p.creatorUserId === user?.id);
      setPlaylists(myPlaylists);
    } catch (e) {
      console.warn('Error loading playlists:', e);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !mediaId) return null;

  const handleToggleAdd = async (playlistId: number) => {
    if (!user) {
      requireAuth(() => {});
      return;
    }

    try {
      if (addedIds.includes(playlistId)) {
        await api.removePlaylistItem(playlistId, mediaId);
        setAddedIds(addedIds.filter(id => id !== playlistId));
      } else {
        await api.addPlaylistItem(playlistId, mediaId);
        setAddedIds([...addedIds, playlistId]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const created = await api.createPlaylist({
        title: newTitle.trim(),
        type: newType,
        isPublic: true
      });
      // Add current media into newly created playlist
      await api.addPlaylistItem(created.id, mediaId);
      setAddedIds([...addedIds, created.id]);
      setPlaylists([created, ...playlists]);
      setNewTitle('');
      setIsCreating(false);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <ListPlus className="w-5 h-5 text-blue-600" />
            <span>Pleylistga Qo'shish</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing playlists list */}
        <div className="max-h-60 overflow-y-auto space-y-2 py-1">
          {isLoading ? (
            <p className="text-center text-xs text-slate-400 py-4">Pleylistlar yuklanmoqda...</p>
          ) : playlists.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-4">Sizda hali pleylistlar mavjud emas.</p>
          ) : (
            playlists.map(p => {
              const isAdded = addedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => handleToggleAdd(p.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition ${
                    isAdded
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-sm">{p.title}</p>
                    <p className="text-[11px] text-slate-400 capitalize">{p.type} · {p.itemCount} ta video</p>
                  </div>
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition ${
                    isAdded ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'
                  }`}>
                    {isAdded && <Check className="w-4 h-4" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Create new playlist toggle */}
        {isCreating ? (
          <form onSubmit={handleCreatePlaylist} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <input
              type="text"
              placeholder="Yangi pleylist nomi..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />

            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setNewType('Playlist')}
                className={`px-3 py-1 rounded-full font-semibold border ${
                  newType === 'Playlist'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Oddiy Pleylist
              </button>
              <button
                type="button"
                onClick={() => setNewType('Tutorial')}
                className={`px-3 py-1 rounded-full font-semibold border ${
                  newType === 'Tutorial'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Darslik / Kurs
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-full"
              >
                Yaratish va Qo'shish
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsCreating(true)}
            className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:border-blue-500 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi Pleylist Yaratish</span>
          </button>
        )}

      </div>
    </div>
  );
}
