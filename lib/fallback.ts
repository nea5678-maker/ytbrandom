import { YouTubeVideoItem } from "@/types/youtube";

// 임베드 가능한 큐레이션 영상 목록 (API 할당량 초과 시 사용)
const FALLBACK_VIDEOS: YouTubeVideoItem[] = [
  {
    videoId: "dQw4w9WgXcQ",
    title: "Rick Astley - Never Gonna Give You Up (Official Music Video)",
    channelTitle: "Rick Astley",
    viewCount: "1400000000",
    publishedAt: "2009-10-25T06:57:33Z",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  },
  {
    videoId: "9bZkp7q19f0",
    title: "PSY - GANGNAM STYLE(강남스타일) M/V",
    channelTitle: "officialpsy",
    viewCount: "5200000000",
    publishedAt: "2012-07-15T07:46:32Z",
    thumbnail: "https://i.ytimg.com/vi/9bZkp7q19f0/hqdefault.jpg",
  },
  {
    videoId: "JGwWNGJdvx8",
    title: "Ed Sheeran - Shape of You (Official Music Video)",
    channelTitle: "Ed Sheeran",
    viewCount: "6000000000",
    publishedAt: "2017-01-30T05:00:02Z",
    thumbnail: "https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg",
  },
  {
    videoId: "kJQP7kiw5Fk",
    title: "Luis Fonsi - Despacito ft. Daddy Yankee",
    channelTitle: "LuisFonsiVEVO",
    viewCount: "8300000000",
    publishedAt: "2017-01-12T15:00:02Z",
    thumbnail: "https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg",
  },
  {
    videoId: "RgKAFK5djSk",
    title: "Wiz Khalifa - See You Again ft. Charlie Puth (Official Video)",
    channelTitle: "Wiz Khalifa",
    viewCount: "5900000000",
    publishedAt: "2015-04-06T15:01:00Z",
    thumbnail: "https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg",
  },
  {
    videoId: "CevxZvSJLk8",
    title: "Katy Perry - Roar (Official) ft. Juicy J",
    channelTitle: "Katy Perry",
    viewCount: "3800000000",
    publishedAt: "2013-09-05T04:00:01Z",
    thumbnail: "https://i.ytimg.com/vi/CevxZvSJLk8/hqdefault.jpg",
  },
  {
    videoId: "YqeW9_5kURI",
    title: "Major Lazer & DJ Snake - Lean On (feat. MØ) (Official Music Video)",
    channelTitle: "Major Lazer",
    viewCount: "3400000000",
    publishedAt: "2015-03-22T19:00:10Z",
    thumbnail: "https://i.ytimg.com/vi/YqeW9_5kURI/hqdefault.jpg",
  },
  {
    videoId: "OPf0YbXqDm0",
    title: "Mark Ronson - Uptown Funk (Official Video) ft. Bruno Mars",
    channelTitle: "Mark Ronson",
    viewCount: "4900000000",
    publishedAt: "2014-11-19T16:00:01Z",
    thumbnail: "https://i.ytimg.com/vi/OPf0YbXqDm0/hqdefault.jpg",
  },
  {
    videoId: "fRh_vgS2dFE",
    title: "Justin Bieber - Sorry (PURPOSE: The Movement)",
    channelTitle: "Justin Bieber",
    viewCount: "3500000000",
    publishedAt: "2015-10-22T16:50:07Z",
    thumbnail: "https://i.ytimg.com/vi/fRh_vgS2dFE/hqdefault.jpg",
  },
  {
    videoId: "PT2_F-1esPk",
    title: "Adele - Hello (Official Music Video)",
    channelTitle: "Adele",
    viewCount: "3200000000",
    publishedAt: "2015-10-22T13:03:00Z",
    thumbnail: "https://i.ytimg.com/vi/PT2_F-1esPk/hqdefault.jpg",
  },
  {
    videoId: "hT_nvWreIhg",
    title: "OneRepublic - Counting Stars (Official Music Video)",
    channelTitle: "OneRepublic",
    viewCount: "3100000000",
    publishedAt: "2013-05-31T00:05:18Z",
    thumbnail: "https://i.ytimg.com/vi/hT_nvWreIhg/hqdefault.jpg",
  },
  {
    videoId: "lp-EO5I60KA",
    title: "Passenger | Let Her Go (Official Video)",
    channelTitle: "Passenger",
    viewCount: "3400000000",
    publishedAt: "2012-07-25T09:16:29Z",
    thumbnail: "https://i.ytimg.com/vi/lp-EO5I60KA/hqdefault.jpg",
  },
  {
    videoId: "7PCkvCPvDXk",
    title: "Imagine Dragons - Believer (Official Music Video)",
    channelTitle: "Imagine Dragons",
    viewCount: "1600000000",
    publishedAt: "2017-02-01T14:00:03Z",
    thumbnail: "https://i.ytimg.com/vi/7PCkvCPvDXk/hqdefault.jpg",
  },
  {
    videoId: "2Vv-BfVoq4g",
    title: "Ed Sheeran - Perfect (Official Music Video)",
    channelTitle: "Ed Sheeran",
    viewCount: "3400000000",
    publishedAt: "2017-09-26T07:00:02Z",
    thumbnail: "https://i.ytimg.com/vi/2Vv-BfVoq4g/hqdefault.jpg",
  },
  {
    videoId: "ru0K8uYEZWw",
    title: "Coldplay - A Sky Full Of Stars (Official Video)",
    channelTitle: "Coldplay",
    viewCount: "1600000000",
    publishedAt: "2014-05-22T00:00:01Z",
    thumbnail: "https://i.ytimg.com/vi/ru0K8uYEZWw/hqdefault.jpg",
  },
  {
    videoId: "WpYeekQkAdc",
    title: "The Chainsmokers & Coldplay - Something Just Like This (Lyric)",
    channelTitle: "The Chainsmokers",
    viewCount: "2100000000",
    publishedAt: "2017-02-22T16:00:06Z",
    thumbnail: "https://i.ytimg.com/vi/WpYeekQkAdc/hqdefault.jpg",
  },
  {
    videoId: "SlPhMPnQ58k",
    title: "Imagine Dragons - Thunder (Official Music Video)",
    channelTitle: "Imagine Dragons",
    viewCount: "1500000000",
    publishedAt: "2017-07-07T14:00:01Z",
    thumbnail: "https://i.ytimg.com/vi/SlPhMPnQ58k/hqdefault.jpg",
  },
  {
    videoId: "nfWlot6h_JM",
    title: "Taylor Swift - Shake It Off (Official Music Video)",
    channelTitle: "Taylor Swift",
    viewCount: "3600000000",
    publishedAt: "2014-08-18T17:00:40Z",
    thumbnail: "https://i.ytimg.com/vi/nfWlot6h_JM/hqdefault.jpg",
  },
  {
    videoId: "bo_efYhYU2A",
    title: "BLACKPINK - 'Kill This Love' M/V",
    channelTitle: "BLACKPINK",
    viewCount: "1600000000",
    publishedAt: "2019-04-05T00:00:01Z",
    thumbnail: "https://i.ytimg.com/vi/bo_efYhYU2A/hqdefault.jpg",
  },
  {
    videoId: "CdXesX6mYUE",
    title: "BTS (방탄소년단) 'Dynamite' Official MV",
    channelTitle: "HYBE LABELS",
    viewCount: "1700000000",
    publishedAt: "2020-08-21T09:00:00Z",
    thumbnail: "https://i.ytimg.com/vi/CdXesX6mYUE/hqdefault.jpg",
  },
];

// Fisher-Yates 셔플
function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function getFallbackVideo(excludeIds: string[] = []): YouTubeVideoItem {
  const excludeSet = new Set(excludeIds);
  const available = FALLBACK_VIDEOS.filter((v) => !excludeSet.has(v.videoId));
  const pool = available.length > 0 ? available : FALLBACK_VIDEOS;
  const shuffled = shuffle(pool);
  return shuffled[0];
}

export { FALLBACK_VIDEOS };
