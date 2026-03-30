import { NextRequest, NextResponse } from "next/server";
import { searchVideos, getVideoDetails, shuffle } from "@/lib/youtube";
import { getFallbackVideo } from "@/lib/fallback";
import { RandomVideoResponse } from "@/types/youtube";
import { getRandomKoreanWord } from "@/lib/words";

// In-memory 캐시 (Vercel KV 미설정 시 사용, 서버리스 재시작 시 초기화됨)
const videoPoolCache = new Map<
  string,
  { data: RandomVideoResponse[]; expiresAt: number }
>();

const CACHE_TTL_MS = 60 * 60 * 1000; // 1시간

function getCacheKey(categoryId: string, region: string, keyword: string): string {
  return `ytb:pool:${categoryId}:${region}:${keyword}`;
}

function getFromCache(cacheKey: string): RandomVideoResponse[] | null {
  const entry = videoPoolCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    videoPoolCache.delete(cacheKey);
    return null;
  }
  return entry.data;
}

function setToCache(cacheKey: string, data: RandomVideoResponse[]): void {
  videoPoolCache.set(cacheKey, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const categoryId = searchParams.get("category") ?? "all";
  const region = searchParams.get("region") ?? undefined;
  const excludeParam = searchParams.get("exclude") ?? "";
  const excludeIds = excludeParam ? excludeParam.split(",").filter(Boolean) : [];

  try {
    const keyword = getRandomKoreanWord();
    const cacheKey = getCacheKey(categoryId, region ?? "global", keyword);
    let pool = getFromCache(cacheKey);

    if (!pool) {
      // 캐시 미스 — YouTube API 호출
      const searchResults = await searchVideos(categoryId, 50, region, keyword);
      const shuffled = shuffle(searchResults);
      const videoIds = shuffled.map((r) => r.videoId);

      // 최대 50개 details 조회
      const details = await getVideoDetails(videoIds.slice(0, 50));
      const embeddable = details.filter((d) => d.embeddable);

      pool = embeddable.map(({ embeddable: _e, ...rest }) => rest);
      setToCache(cacheKey, pool);
    }

    // exclude 목록 제거
    const excludeSet = new Set(excludeIds);
    const available = pool.filter((v) => !excludeSet.has(v.videoId));
    const candidates = available.length > 0 ? available : pool;

    const randomIdx = Math.floor(Math.random() * candidates.length);
    const selected: RandomVideoResponse | null = candidates[randomIdx] ?? null;

    if (!selected) {
      // 풀이 비어있으면 fallback
      const fallback = getFallbackVideo(excludeIds);
      return NextResponse.json({ ...fallback, fallback: true });
    }

    return NextResponse.json(selected);
  } catch (error: unknown) {
    const status = (error as { status?: number }).status;

    // API 할당량 초과 또는 기타 에러 → fallback
    if (status === 403 || status === 429) {
      const fallback = getFallbackVideo(excludeIds);
      return NextResponse.json({ ...fallback, fallback: true });
    }

    console.error("[random-video] error:", error);
    const fallback = getFallbackVideo(excludeIds);
    return NextResponse.json({ ...fallback, fallback: true });
  }
}
