import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import type { MouseEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Heart } from 'lucide-react';

export type FavoriteType = 'supply' | 'machinery' | 'package' | 'product';

interface FavoriteButtonProps {
  targetType: FavoriteType;
  targetId: string;
  size?: 'sm' | 'md';
  className?: string;
  onChange?: (isFavorite: boolean) => void;
}

export function FavoriteButton({
  targetType,
  targetId,
  size = 'md',
  className = '',
  onChange,
}: FavoriteButtonProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [favorite, setFavorite] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setFavorite(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('is_favorite', {
          p_type: targetType,
          p_id: targetId,
        });
        if (error) throw error;
        if (!cancelled) setFavorite(Boolean(data));
      } catch (error) {
        console.error('Error checking favorite:', error);
      }
    })();
    return () => { cancelled = true; };
  }, [user, targetType, targetId]);

  const handleToggle = async (e: MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.warning('请先登录后再收藏');
      return;
    }
    if (busy) return;
    setBusy(true);
    const prev = favorite;
    setFavorite(!prev); // 乐观更新
    try {
      const { data, error } = await supabase.rpc('toggle_favorite', {
        p_type: targetType,
        p_id: targetId,
      });
      if (error) throw error;
      setFavorite(Boolean(data));
      onChange?.(Boolean(data));
      toast.success(data ? '已加入收藏' : '已取消收藏');
    } catch (error) {
      setFavorite(prev); // 回滚
      toast.error('操作失败：' + (getErrorMessage(error)));
    } finally {
      setBusy(false);
    }
  };

  const sizeClass = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';

  return (
    <button
      onClick={handleToggle}
      disabled={busy}
      title={favorite ? '取消收藏' : '收藏'}
      className={`${sizeClass} ${className} flex items-center justify-center rounded-full border transition-all hover:scale-110 disabled:opacity-60 ${
        favorite
          ? 'bg-red-50 border-red-200 text-red-500'
          : 'bg-white border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200'
      }`}
    >
      <Heart className={`${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} ${favorite ? 'fill-current' : ''}`} />
    </button>
  );
}
