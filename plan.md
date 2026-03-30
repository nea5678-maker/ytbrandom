# YouTube Random Player — 상세 구현 계획

> PRD v2.0 기반 | 작성일: 2026-03-25

---

## 목차

1. [Phase 0: 환경 세팅](#phase-0)
2. [Phase 1: MVP](#phase-1)
3. [Phase 2: 사용자 기능](#phase-2)
4. [Phase 3: 최적화](#phase-3)
5. [파일별 구현 명세](#파일별-구현-명세)
6. [데이터 흐름 상세](#데이터-흐름-상세)
7. [에러 처리 전략](#에러-처리-전략)

---

## Phase 0: 환경 세팅 {#phase-0}

### 0-1. 프로젝트 초기화

```bash
npx create-next-app@14 . --typescript --app --tailwind=false --eslint
```

설치 패키지:
```bash
npm install @mantine/core @mantine/hooks @mantine/notifications @mantine/dates
npm install @tabler/icons-react
npm install @upstash/redis   # Vercel KV 캐싱 (선택)
npm install postcss postcss-preset-mantine
```

### 0-2. Mantine 설정 파일

- `postcss.config.cjs` — `postcss-preset-mantine` 등록
- `app/layout.tsx` — `ColorSchemeScript` + `MantineProvider` 래핑
- `app/globals.css` — Mantine 기본 스타일 import

### 0-3. 환경변수 구성

`.env.local` 파일 생성:
```
YOUTUBE_API_KEY=...           # Google Cloud Console 발급
UPSTASH_REDIS_URL=...         # Upstash 콘솔 (선택)
UPSTASH_REDIS_TOKEN=...       # Upstash 콘솔 (선택)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`.env.example` 파일도 함께 생성 (키 값은 빈칸으로).

### 0-4. YouTube API 키 발급 확인

Route Handler(`/api/random-video`)에서 간단한 `search.list` 호출로 응답 검증.
curl 또는 브라우저로 `GET /api/random-video` → 200 응답 확인.

### 0-5. Vercel 배포 파이프라인

- GitHub repo 생성 후 Vercel 연결
- Vercel 프로젝트 환경변수에 `YOUTUBE_API_KEY` 등록
- `main` 브랜치 push → 자동 배포 확인

**완료 기준:** localhost & Vercel 모두에서 `/api/random-video` 200 응답

---

## Phase 1: MVP {#phase-1}

### 1-1. 타입 정의 (`types/youtube.ts`)

```ts
// 구현할 타입
interface YouTubeVideoItem {
  videoId: string
  title: string
  channelTitle: string
  viewCount: string
  publishedAt: string
  thumbnail: string
  duration?: string
}

interface RandomVideoResponse extends YouTubeVideoItem {}

interface ApiError {
  error: string
  fallback?: boolean
}
```

### 1-2. 상수 및 유틸 (`lib/`)

**`lib/categories.ts`**
- 10개 카테고리 정의 (categoryId + label + 시드 키워드 배열 10~30개)
- 전체(ALL) 포함

**`lib/youtube.ts`**
- `fetchRandomVideo(category, excludeIds): Promise<YouTubeVideoItem>` 함수
- `search.list` 호출 → Fisher-Yates 셔플 → 단일 영상 반환
- `videos.list`로 상세 메타데이터 보완
- 임베드 불가 여부 필터링 (`embeddable: true` 조건 처리)

**`lib/fallback.ts`**
- 10~20개 큐레이션 영상 JSON 하드코딩
- `getFallbackVideo(excludeIds): YouTubeVideoItem` 함수

### 1-3. Route Handler (`app/api/`)

**`app/api/random-video/route.ts`**

처리 흐름:
1. Query params 파싱 (`category`, `exclude`)
2. Vercel KV 캐시 확인 (`cache:videos:{category}` 키)
3. 캐시 미스 → YouTube `search.list` 호출 (해당 카테고리 키워드 랜덤 1개)
4. 결과 Fisher-Yates 셔플 후 KV에 저장 (TTL 3600초)
5. `exclude` 목록 제거 후 첫 번째 항목 반환
6. `videos.list`로 `viewCount`, `embeddable` 등 상세 정보 보완
7. 에러 시 fallback 반환

응답 형식:
```json
{
  "videoId": "...",
  "title": "...",
  "channelTitle": "...",
  "viewCount": "...",
  "publishedAt": "...",
  "thumbnail": "..."
}
```

### 1-4. 커스텀 훅 (`hooks/`)

**`hooks/useRandomVideo.ts`**

상태:
```ts
const [video, setVideo] = useState<YouTubeVideoItem | null>(null)
const [loading, setLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
const seenIds = useRef<Set<string>>(new Set())
```

기능:
- `fetchNext(category?: string)` — 새 영상 요청, `seenIds`에 추가
- 중복 방지: `exclude` 파라미터에 `seenIds` 전달
- 세션 풀 소진 시 `seenIds` 초기화 후 재요청
- 재시도 로직: 임베드 불가 시 최대 3회 자동 재시도

### 1-5. 컴포넌트 구현

**`components/ThemeToggle.tsx`** (가장 단순, 먼저 구현)
- `useMantineColorScheme()` 훅으로 토글
- `ActionIcon` + 달/해 아이콘

**`components/CategoryFilter.tsx`**
- `Chip.Group` (단일 선택) + `Chip` × 10개
- 가로 스크롤 (`ScrollArea` 래핑, 모바일 대응)
- `onChange` → 상위로 선택 카테고리 전달

**`components/Player.tsx`** (`"use client"`)
- `"use client"` 선언
- YouTube IFrame Player API 초기화 (`window.YT.Player`)
- `<Script src="https://www.youtube.com/iframe_api" />` 로드
- Props: `videoId`, `onEnded`, `onError`, `onReady`
- `AspectRatio ratio={16/9}` 래핑
- `autoplay=1` 임베드

**`components/VideoInfo.tsx`**
- `Card` + `Text` + `Badge`
- 제목, 채널명, 조회수(포맷: 1.2만), 업로드일(상대시간: "3일 전") 표시
- Skeleton 로딩 상태 처리

### 1-6. 메인 페이지 (`app/page.tsx`)

레이아웃 구조:
```
AppShell
├── Header: 로고 | ThemeToggle
├── Main:
│   ├── CategoryFilter
│   ├── Player (AspectRatio)
│   ├── VideoInfo
│   └── Button Group: [랜덤 재생] [다음 영상]
```

상태 관리:
- `selectedCategory` — 선택된 카테고리
- `useRandomVideo` 훅 연결

**완료 기준:** 카테고리 선택 → 랜덤 재생 → 다음 버튼 정상 동작

---

## Phase 2: 사용자 기능 {#phase-2}

### 2-1. 즐겨찾기 (`hooks/useFavorites.ts`)

```ts
// LocalStorage 키: 'ytb-random-favorites'
interface Favorite extends YouTubeVideoItem {
  savedAt: string  // ISO 날짜
}

// 반환값
{
  favorites: Favorite[]
  addFavorite(video: YouTubeVideoItem): void
  removeFavorite(videoId: string): void
  isFavorite(videoId: string): boolean
}
```

`@mantine/hooks`의 `useLocalStorage` 활용.

### 2-2. 즐겨찾기 UI (`components/FavoriteDrawer.tsx`)

- `Drawer` (position="right", size="md")
- `ScrollArea` + `Stack` 내부에 즐겨찾기 목록
- 각 항목: 썸네일 + 제목 + 채널명 + 삭제 버튼 + 재생 버튼
- 빈 목록 시 안내 메시지

즐겨찾기 버튼 (`ActionIcon`):
- VideoInfo 카드 우측 상단에 배치
- 하트 아이콘: 저장됨(빨간) / 미저장(회색) 토글
- 클릭 시 `addFavorite` / `removeFavorite` 호출

### 2-3. 공유하기

`components/VideoInfo.tsx` 내 공유 버튼 추가:
- `ActionIcon` + 공유 아이콘
- `navigator.clipboard.writeText(`https://youtu.be/${videoId}`)`
- 성공 시 `@mantine/notifications`로 토스트 알림

### 2-4. 자동 연속재생

`Player.tsx`에 `autoPlay` prop 추가:
- `onEnded` 콜백 → `fetchNext()` 자동 호출
- VideoInfo 카드 하단에 "자동 연속재생" `Switch` 토글
- 상태는 `useLocalStorage`로 영속화

### 2-5. 시청 히스토리

`hooks/useRandomVideo.ts` 확장:
- `history: YouTubeVideoItem[]` 상태 추가
- 영상 재생 시마다 history 배열 앞에 추가 (최대 20개)

`app/page.tsx` 하단에 `Accordion` 패널:
- "시청 히스토리 (N)" 타이틀
- `List` 컴포넌트로 영상 목록 표시
- 클릭 시 해당 영상 바로 재생

**완료 기준:** 즐겨찾기 저장/조회/재생 완전 동작

---

## Phase 3: 최적화 {#phase-3}

### 3-1. Vercel KV 캐싱 강화

`app/api/random-video/route.ts` 내 캐시 전략:
- 캐시 키: `ytb:pool:{category}:{keyword}` (카테고리 + 키워드 조합)
- TTL: 3600초 (1시간)
- 풀 크기: 50개 영상 ID + 메타데이터
- 캐시 히트 시 API 호출 없이 즉시 반환
- KV 미설정 시 in-memory Map으로 fallback (서버리스 재시작 시 초기화 허용)

### 3-2. 임베드 불가 자동 스킵

`Player.tsx` 개선:
- `onError` 이벤트 코드 분류:
  - `2` — 잘못된 videoId
  - `5` — HTML5 재생 불가
  - `100` — 삭제된 영상
  - `101`, `150` — 임베드 금지
- 에러 코드 수신 시 `onError(code)` 콜백 → `useRandomVideo`에서 `fetchNext()` 재호출
- 최대 3회 재시도 후 실패 시 `Alert` 표시

### 3-3. 모바일 UX 개선

- 버튼 그룹 → 모바일에서 하단 fixed bar (`position: fixed; bottom: 0`)
- CategoryFilter 가로 스크롤 스냅 적용
- Player 모바일에서 전체 너비 (padding 없음)
- `useViewportSize()` 훅으로 breakpoint 감지

### 3-4. OG 메타태그

`app/layout.tsx`에 기본 OG 태그:
```tsx
export const metadata: Metadata = {
  title: 'YouTube Random Player',
  description: '버튼 하나로 랜덤 유튜브 영상 재생',
  openGraph: {
    title: 'YouTube Random Player',
    images: ['/og-image.png'],
  },
}
```

공유 시 현재 영상 정보를 포함한 동적 OG URL 생성 (선택).

**완료 기준:** 10명 동시 사용 시 API 한도 내 유지

---

## 파일별 구현 명세

### 구현 순서 (의존성 기반)

```
1. types/youtube.ts                  # 타입 먼저
2. lib/categories.ts                 # 카테고리 상수
3. lib/fallback.ts                   # fallback 데이터
4. lib/youtube.ts                    # API 유틸
5. app/api/random-video/route.ts     # Route Handler
6. app/layout.tsx                    # Mantine Provider
7. components/ThemeToggle.tsx        # 단순 컴포넌트
8. components/CategoryFilter.tsx
9. hooks/useRandomVideo.ts
10. components/Player.tsx            # 복잡한 IFrame
11. components/VideoInfo.tsx
12. app/page.tsx                     # 조립
13. hooks/useFavorites.ts            # Phase 2
14. components/FavoriteDrawer.tsx    # Phase 2
```

### 각 파일 핵심 구현 포인트

| 파일 | 핵심 포인트 |
|---|---|
| `types/youtube.ts` | `YouTubeVideoItem`, `RandomVideoResponse`, `Category` 인터페이스 |
| `lib/categories.ts` | `CATEGORIES` const array, 각 카테고리에 키워드 15개 이상 |
| `lib/youtube.ts` | `search.list` 파라미터: `type=video`, `videoEmbeddable=true`, `maxResults=50` |
| `lib/fallback.ts` | 임베드 가능한 영상 20개 이상 하드코딩 (주기적 검증 필요) |
| `route.ts` | `YOUTUBE_API_KEY` 서버 전용 접근, `NextResponse.json()` 반환 |
| `Player.tsx` | `useEffect`로 `window.YT` 로드 감지, `playerRef.current` 관리 |
| `useRandomVideo.ts` | `abortController`로 중복 요청 취소, `seenIds` Set 관리 |

---

## 데이터 흐름 상세

### 랜덤 영상 요청 시퀀스

```
[사용자: "랜덤 재생" 클릭]
    |
    v
[useRandomVideo.fetchNext(category)]
    |-- loading = true
    |-- exclude = Array.from(seenIds).join(',')
    |
    v
[fetch GET /api/random-video?category=10&exclude=id1,id2,...]
    |
    v
[Route Handler: random-video/route.ts]
    |-- KV 캐시 확인 (캐시 히트 → 즉시 반환)
    |-- 캐시 미스 → YouTube search.list 호출
    |       params: q="{랜덤 키워드}", videoCategoryId=10,
    |               type=video, videoEmbeddable=true,
    |               maxResults=50, order=relevance
    |-- Fisher-Yates 셔플
    |-- KV 저장 (TTL 3600)
    |-- exclude 목록 제거
    |-- 첫 번째 videoId 선택
    |-- videos.list로 메타데이터 보완
    |       fields: snippet(title, channelTitle, publishedAt),
    |               statistics(viewCount), status(embeddable)
    |-- embeddable=false 시 재시도 (최대 3회)
    |
    v
[응답: YouTubeVideoItem JSON]
    |
    v
[useRandomVideo]
    |-- seenIds.add(videoId)
    |-- setVideo(data)
    |-- loading = false
    |
    v
[Player.tsx: videoId prop 변경]
    |-- IFrame Player loadVideoById(videoId)
    |-- autoplay=1
    |
[VideoInfo.tsx: video prop 변경]
    |-- 제목, 채널, 조회수, 날짜 렌더링
```

### 카테고리 변경 시퀀스

```
[사용자: 카테고리 Chip 클릭]
    |
    v
[CategoryFilter.onChange(categoryId)]
    |
    v
[page.tsx: setSelectedCategory(categoryId)]
    |-- seenIds 초기화 (새 카테고리이므로)
    |
    v
[useRandomVideo.fetchNext(newCategory)]
    |-- (위 랜덤 요청 시퀀스와 동일)
```

---

## 에러 처리 전략

### 계층별 에러 처리

```
Layer 1: YouTube IFrame (클라이언트)
  - onError(errorCode) → 자동 스킵 (최대 3회)
  - onStateChange(-1) → 삭제된 영상 감지 → 자동 스킵

Layer 2: fetch (클라이언트)
  - network error → Mantine Alert "네트워크 연결을 확인하세요" + 재시도 버튼
  - 5xx → "서버 오류" Alert + 재시도 버튼
  - 응답 지연 3초 초과 → AbortController로 취소 후 재시도

Layer 3: Route Handler (서버)
  - 403 (할당량 초과) → fallback.ts 큐레이션 반환 (HTTP 200으로 래핑)
  - 400 (잘못된 파라미터) → 기본값으로 재시도
  - KV 연결 실패 → 캐시 없이 API 직접 호출로 degradation

Layer 4: 세션 풀 소진
  - seenIds.size >= 전체 풀 크기 → seenIds 초기화 후 fetchNext
```

### 사용자 노출 에러 메시지

| 상황 | 메시지 | 액션 |
|---|---|---|
| 네트워크 단절 | "인터넷 연결을 확인해주세요" | 재시도 버튼 |
| 영상 재생 불가 | "다른 영상을 불러오는 중..." | 자동 스킵 (3초 후) |
| API 할당량 초과 | 사용자에게 미노출 (fallback 자동 적용) | - |
| 모든 시도 실패 | "잠시 후 다시 시도해주세요" | 재시도 버튼 |

---

## 미결 사항 및 결정 필요 항목

1. **Vercel KV vs In-Memory 캐시**: Vercel KV 미사용 시 서버리스 함수 재시작마다 캐시 초기화됨. Hobby 플랜에서 KV 설정 여부 결정 필요.
2. **fallback 영상 선정**: `lib/fallback.ts`에 넣을 큐레이션 영상 목록 직접 선정 필요 (임베드 가능 여부 주기적 확인 필요).
3. **모바일 fixed bar 높이**: IFrame 하단이 fixed bar에 가려지지 않도록 padding-bottom 계산 필요.
4. **YouTube API 키 도메인 제한**: Google Cloud Console에서 `localhost` + Vercel 도메인으로 HTTP 레퍼러 제한 설정 권장.

---

## 버그 수정 계획

### BUG-1: 한국 설정해도 외국 영상이 나오는 문제

#### 원인 분석

현재 `lib/categories.ts`의 키워드가 전부 **영어**로 작성되어 있음.
YouTube API의 `regionCode=KR`은 "한국에서 시청 가능한 영상"을 의미할 뿐,
"한국어 콘텐츠"를 보장하지 않음.
`relevanceLanguage=ko`만으로는 영어 키워드 검색 결과를 한국어로 바꾸지 못함.

#### 해결 방향

`Category` 타입에 `keywords_ko` 배열을 추가하고,
region=KR일 때 한국어 키워드를 사용해 검색하도록 분기.

#### 수정 파일 및 내용

**`types/youtube.ts`**
- `Category` 인터페이스에 `keywords_ko: string[]` 필드 추가

**`lib/categories.ts`**
- 각 카테고리에 `keywords_ko` 배열 추가 (카테고리별 15개 이상)
- 예시:
  ```
  음악:    ["라이브 공연", "뮤직비디오", "어쿠스틱 커버", "케이팝", "인디음악", ...]
  게임:    ["게임 플레이", "공략", "스피드런", "리뷰", "롤 하이라이트", ...]
  요리:    ["레시피", "먹방", "쿠킹", "길거리음식", "홈쿠킹", ...]
  여행:    ["국내여행", "여행 브이로그", "숨은명소", "제주도", "부산여행", ...]
  교육:    ["강의", "과학실험", "수학", "역사", "공부법", ...]
  ...
  ```

**`lib/categories.ts` — `getRandomKeyword` 함수 수정**
- `region` 파라미터 추가
- region=KR이면 `keywords_ko` 배열에서 랜덤 선택, 아니면 기존 `keywords` 사용
  ```ts
  export function getRandomKeyword(categoryId: string, region?: string): string
  ```

**`lib/youtube.ts` — `searchVideos` 함수**
- `getRandomKeyword(categoryId, region)` 호출로 변경 (이미 region 파라미터는 있음)
- 한국 검색 시 추가 파라미터:
  - `regionCode=KR`
  - `relevanceLanguage=ko`
  - `q="{한국어 키워드}"` (한국어 키워드로 검색)

**`app/api/random-video/route.ts`**
- 변경 없음 (이미 region을 youtube.ts로 전달 중)

#### 완료 기준

- 한국 모드 선택 시 검색 결과의 80% 이상이 한국어 콘텐츠
- 글로벌 모드에서는 기존과 동일하게 동작

---

### BUG-2: 동일 영상 반복 등장 문제

#### 원인 분석

1. **클라이언트 seenIds가 메모리(useRef)에만 존재**
   - 페이지 새로고침 시 `seenIds` 초기화 → 동일 영상 재등장 가능

2. **서버가 항상 `candidates[0]`를 반환**
   - 서버 캐시 풀(50개)은 한 번 셔플 후 고정됨
   - `exclude` 목록에 없는 첫 번째 영상만 반환 → 새 세션마다 같은 영상이 1번으로 등장
   - 결과: 새로고침할 때마다 항상 같은 영상부터 시작

3. **`seenIds.size >= 30` 도달 시 강제 초기화**
   - 30개 본 뒤 처음으로 돌아와 동일한 영상 재등장

#### 해결 방향

**클라이언트**: `seenIds`를 `sessionStorage`에 영속화 → 새로고침해도 세션 내 이력 유지

**서버**: 캐시 풀에서 `candidates[0]`이 아닌 **랜덤 인덱스**로 반환 → 같은 풀이어도 매 요청마다 다른 영상

#### 수정 파일 및 내용

**`hooks/useRandomVideo.ts`**

`seenIds`를 `useRef` 대신 `sessionStorage` 기반으로 변경:
```ts
// 초기화 시 sessionStorage에서 복원
const loadSeenIds = (): Set<string> => {
  if (typeof window === "undefined") return new Set();
  const raw = sessionStorage.getItem("ytb-seen-ids");
  return raw ? new Set(JSON.parse(raw)) : new Set();
};

// 저장 시 sessionStorage에 동기화
const saveSeenIds = (ids: Set<string>) => {
  sessionStorage.setItem("ytb-seen-ids", JSON.stringify([...ids]));
};
```

- `useState`로 초기값을 `loadSeenIds()` 로 세팅
- `seenIds.add()` 할 때마다 `saveSeenIds()` 호출
- `resetCategory()` 시 `sessionStorage` 항목도 함께 삭제
- 탭을 닫으면 `sessionStorage` 자동 삭제되므로 브라우저 재시작 시 초기화

**`app/api/random-video/route.ts`**

`candidates[0]` 고정 반환 → **랜덤 인덱스** 반환으로 변경:
```ts
// 변경 전
selected = candidates[0];

// 변경 후
const randomIdx = Math.floor(Math.random() * Math.min(candidates.length, 10));
selected = candidates[randomIdx];
```
- 후보 중 상위 10개 안에서 랜덤 선택 → 매 요청마다 다른 영상
- `exclude` 목록으로 이미 본 영상은 이미 걸러진 상태

#### 완료 기준

- 페이지 새로고침 후에도 직전 세션과 같은 영상이 즉시 재등장하지 않음
- "다음 영상" 10회 클릭 시 중복 없음 (세션 내 기준)
- 탭 닫고 재오픈 시 seenIds 초기화 (정상 동작)

---

### 수정 순서

1. BUG-1: `types/youtube.ts` → `lib/categories.ts` → `lib/youtube.ts`
2. BUG-2: `hooks/useRandomVideo.ts` → `app/api/random-video/route.ts`
