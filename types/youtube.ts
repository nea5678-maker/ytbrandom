export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channelTitle: string;
  viewCount: string;
  publishedAt: string;
  thumbnail: string;
}

export interface Category {
  id: string;
  label: string;
  emoji: string;
  keywords: string[];
}

export interface RandomVideoResponse extends YouTubeVideoItem {
  fallback?: boolean;
}

export interface ApiErrorResponse {
  error: string;
}
