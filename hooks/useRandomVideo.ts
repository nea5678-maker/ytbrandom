"use client";

import { useState, useRef, useCallback } from "react";
import { YouTubeVideoItem } from "@/types/youtube";

const MAX_RETRIES = 3;
const SESSION_KEY = "ytb-seen-ids";

function loadSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveSeenIds(ids: Set<string>): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(Array.from(ids)));
  } catch {}
}

export function useRandomVideo() {
  const [video, setVideo] = useState<YouTubeVideoItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<YouTubeVideoItem[]>([]);

  const seenIds = useRef<Set<string>>(loadSeenIds());
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchNext = useCallback(
    async (categoryId = "all", region?: string, retryCount = 0) => {
      // 이전 요청 취소
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const exclude = Array.from(seenIds.current).join(",");
        const params = new URLSearchParams({ category: categoryId });
        if (exclude) params.set("exclude", exclude);
        if (region) params.set("region", region);

        const res = await fetch(`/api/random-video?${params}`, {
          signal: controller.signal,
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data: YouTubeVideoItem = await res.json();

        // 이미 본 영상이면 재시도
        if (seenIds.current.has(data.videoId) && retryCount < MAX_RETRIES) {
          return fetchNext(categoryId, region, retryCount + 1);
        }

        // 세션 풀 소진 감지 (exclude 수 >= 30 이상이면 초기화)
        if (seenIds.current.size >= 30) {
          seenIds.current.clear();
        }

        seenIds.current.add(data.videoId);
        saveSeenIds(seenIds.current);
        setVideo(data);
        setHistory((prev) => [data, ...prev].slice(0, 20));
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError("영상을 불러오지 못했습니다. 다시 시도해주세요.");
        console.error("[useRandomVideo]", err);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const resetCategory = useCallback(() => {
    seenIds.current.clear();
    saveSeenIds(seenIds.current);
  }, []);

  return { video, loading, error, history, fetchNext, resetCategory };
}
