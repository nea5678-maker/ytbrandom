import { YouTubeVideoItem } from "@/types/youtube";
import { getRandomKeyword } from "./categories";
import { getRandomKoreanWord } from "./words";

const API_KEY = process.env.YOUTUBE_API_KEY;
const BASE_URL = "https://www.googleapis.com/youtube/v3";

// Fisher-Yates 셔플
export function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function formatViewCount(count: string): string {
  const num = parseInt(count, 10);
  if (isNaN(num)) return "0";
  if (num >= 100_000_000) return `${(num / 100_000_000).toFixed(1)}억`;
  if (num >= 10_000) return `${(num / 10_000).toFixed(1)}만`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}천`;
  return num.toString();
}

export function formatRelativeTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  if (years > 0) return `${years}년 전`;
  if (months > 0) return `${months}달 전`;
  if (days > 0) return `${days}일 전`;
  if (hours > 0) return `${hours}시간 전`;
  if (minutes > 0) return `${minutes}분 전`;
  return "방금 전";
}

interface SearchResult {
  videoId: string;
}

interface VideoDetail extends YouTubeVideoItem {
  embeddable: boolean;
}

export async function searchVideos(
  categoryId: string,
  maxResults = 50,
  region?: string,
  keyword?: string
): Promise<SearchResult[]> {
  if (!API_KEY) throw new Error("YOUTUBE_API_KEY is not set");

  const resolvedKeyword = keyword ?? (region === "KR" ? getRandomKoreanWord() : getRandomKeyword(categoryId));
  const params = new URLSearchParams({
    part: "id",
    q: resolvedKeyword,
    type: "video",
    videoEmbeddable: "true",
    videoDuration: "medium",
    maxResults: String(maxResults),
    order: "relevance",
    key: API_KEY,
  });

  if (categoryId !== "all") {
    params.set("videoCategoryId", categoryId);
  }

  if (region) {
    params.set("regionCode", region);
    params.set("relevanceLanguage", region === "KR" ? "ko" : "en");
  }

  const res = await fetch(`${BASE_URL}/search?${params}`);
  if (!res.ok) {
    const err = await res.json();
    throw Object.assign(new Error("YouTube search failed"), {
      status: res.status,
      detail: err,
    });
  }

  const data = await res.json();
  return (data.items ?? [])
    .map((item: { id: { videoId: string } }) => ({
      videoId: item.id.videoId,
    }))
    .filter((item: SearchResult) => Boolean(item.videoId));
}

export async function getVideoDetails(
  videoIds: string[]
): Promise<VideoDetail[]> {
  if (!API_KEY) throw new Error("YOUTUBE_API_KEY is not set");
  if (videoIds.length === 0) return [];

  const params = new URLSearchParams({
    part: "snippet,statistics,status",
    id: videoIds.join(","),
    key: API_KEY,
  });

  const res = await fetch(`${BASE_URL}/videos?${params}`);
  if (!res.ok) throw new Error("YouTube videos.list failed");

  const data = await res.json();
  return (data.items ?? []).map(
    (item: {
      id: string;
      snippet: {
        title: string;
        channelTitle: string;
        publishedAt: string;
        thumbnails: { high?: { url: string }; default?: { url: string } };
      };
      statistics: { viewCount?: string };
      status: { embeddable: boolean };
    }) => ({
      videoId: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      thumbnail:
        item.snippet.thumbnails.high?.url ??
        item.snippet.thumbnails.default?.url ??
        `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
      viewCount: item.statistics.viewCount ?? "0",
      embeddable: item.status.embeddable,
    })
  );
}
