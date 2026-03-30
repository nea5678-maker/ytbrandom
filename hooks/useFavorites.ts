"use client";

import { useLocalStorage } from "@mantine/hooks";
import { YouTubeVideoItem } from "@/types/youtube";

export interface Favorite extends YouTubeVideoItem {
  savedAt: string;
}

const STORAGE_KEY = "ytb-random-favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useLocalStorage<Favorite[]>({
    key: STORAGE_KEY,
    defaultValue: [],
  });

  const addFavorite = (video: YouTubeVideoItem) => {
    setFavorites((prev) => {
      if (prev.some((f) => f.videoId === video.videoId)) return prev;
      return [{ ...video, savedAt: new Date().toISOString() }, ...prev];
    });
  };

  const removeFavorite = (videoId: string) => {
    setFavorites((prev) => prev.filter((f) => f.videoId !== videoId));
  };

  const isFavorite = (videoId: string): boolean =>
    favorites.some((f) => f.videoId === videoId);

  return { favorites, addFavorite, removeFavorite, isFavorite };
}
