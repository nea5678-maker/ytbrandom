# 🎲 YouTube Random Player — PRD v2.0

> **Stack:** Next.js 14 (App Router) · Mantine UI v7 · YouTube Data API v3
> **Date:** 2026년 3월 | **Status:** 기획 확정

---

## 1. 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 프로젝트명 | YouTube Random Player |
| 목적 | 버튼 하나로 랜덤 유튜브 영상을 재생하는 웹 서비스 |
| 타겟 사용자 | 유튜브에서 무엇을 볼지 모르거나 탐색 자체가 귀찮은 모든 사용자 |
| 프론트엔드 | Next.js 14 (App Router) + TypeScript |
| UI 라이브러리 | Mantine UI v7 (다크/라이트 테마 토글 지원) |
| 영상 소스 | YouTube Data API v3 (Google Cloud Console 발급) |
| 배포 | Vercel (정적 + Edge Functions) |
| 예상 개발기간 | 1인 기준 2~3주 (MVP 포함) |

---

## 2. 기술 스택 상세

### 2.1 Next.js 14 — App Router

App Router를 선택하는 이유:

- **Server Components** 로 초기 로딩 속도 최적화
- **Route Handlers** (`/app/api/*`) 로 YouTube API 키를 서버사이드에서 안전하게 관리
- `next/image` 로 썸네일 이미지 최적화 자동 처리
- `"use client"` 최소화 → YouTube IFrame은 클라이언트 전용 컴포넌트로 분리

### 2.2 Mantine UI v7

Mantine을 선택하는 이유:

- `ColorSchemeScript` + `MantineProvider` 로 다크/라이트 SSR 깜빡임 없이 지원
- `@mantine/hooks`의 `useLocalStorage` 로 테마 설정 영속화
- `ActionIcon`, `Badge`, `Chip.Group`, `Skeleton` 등 필요한 컴포넌트 즉시 활용
- CSS Modules 기반 → 일관된 스타일링

### 2.3 YouTube Data API v3

| 엔드포인트 | 용도 | 소비 유닛 | 사용 시점 |
|---|---|---|---|
| `search.list` | 카테고리/키워드 기반 영상 검색 | 100 유닛/회 | 랜덤 영상 풀 구성 |
| `videos.list` | 영상 상세 정보 (제목·채널·조회수) | 1 유닛/회 | 메타데이터 표시 |
| `channels.list` | 채널 썸네일·구독자수 | 1 유닛/회 | 채널 정보 표시 |
| `playlistItems.list` | 인기 동영상 풀 보완 | 1 유닛/회 | 카테고리 보완용 |

- 일일 무료 할당량: **10,000 유닛** → `search.list` 최대 100회/일
- 대응책: 검색 결과를 **Vercel KV**에 1시간 캐싱 → 실제 소비 유닛 대폭 절감

---

## 3. 시스템 아키텍처

### 3.1 전체 흐름

```
사용자 클릭
    │
    ▼
[Client] useRandomVideo 훅
    │  fetch('/api/random-video?category=10&exclude=id1,id2')
    ▼
[Route Handler] /api/random-video/route.ts
    │  YOUTUBE_API_KEY (서버 전용)
    │  search.list → Fisher-Yates 셔플
    │  Vercel KV 캐시 확인/저장
    ▼
[YouTube Data API v3]
    │  영상 ID + 메타데이터 반환
    ▼
[Client] YouTube IFrame Player API
    │  autoplay=1 임베드 재생
    ▼
사용자 시청
```

### 3.2 프로젝트 디렉터리 구조

```
app/
├── layout.tsx                    # MantineProvider + ColorSchemeScript
├── page.tsx                      # 메인 페이지 (Server Component)
└── api/
    ├── random-video/
    │   └── route.ts              # YouTube API 호출 (API 키 보호)
    └── video-info/
        └── route.ts              # 영상 상세정보

components/
├── Player.tsx                    # YouTube IFrame 래퍼 ("use client")
├── CategoryFilter.tsx            # Mantine Chip.Group 카테고리 필터
├── VideoInfo.tsx                 # 영상 제목·채널·조회수 표시
├── FavoriteDrawer.tsx            # Mantine Drawer 즐겨찾기 패널
└── ThemeToggle.tsx               # 다크/라이트 토글 버튼

hooks/
├── useRandomVideo.ts             # 랜덤 영상 페칭·중복방지 커스텀 훅
└── useFavorites.ts               # LocalStorage 즐겨찾기 커스텀 훅

lib/
├── youtube.ts                    # YouTube API 클라이언트 유틸
├── categories.ts                 # 카테고리 ID + 시드 키워드 상수
└── fallback.ts                   # API 할당량 초과 시 큐레이션 fallback

types/
└── youtube.ts                    # YouTube API 응답 타입 정의

.env.local                        # YOUTUBE_API_KEY (NEXT_PUBLIC_ 절대 금지)
```

---

## 4. 핵심 기능 정의

| 기능 | 설명 | 우선순위 | 구현 방법 |
|---|---|---|---|
| 랜덤 재생 | 버튼 클릭 → 랜덤 영상 즉시 재생 | **P0** | IFrame API + Route Handler |
| 카테고리 필터 | 장르 선택 → 해당 범주 내 랜덤 재생 | **P0** | Mantine `Chip.Group` |
| 다음 영상 | 현재 영상 스킵 → 다음 랜덤 | **P0** | `useRandomVideo` 훅 |
| 중복 방지 | 세션 내 시청 영상 재등장 방지 | **P0** | `Set` + `useRef` |
| 다크/라이트 토글 | 테마 전환, SSR 깜빡임 없음 | **P0** | Mantine `ColorScheme` |
| 즐겨찾기 | 현재 영상 저장/목록 조회/재생 | **P1** | LocalStorage + `Drawer` |
| 영상 정보 표시 | 제목·채널·조회수·업로드일 | **P1** | `videos.list` API |
| 공유하기 | 현재 영상 URL 클립보드 복사 | **P1** | Mantine notifications |
| 자동 연속재생 | 영상 종료 시 다음 랜덤 자동 재생 | **P2** | IFrame `onStateChange` |
| 시청 히스토리 | 세션 내 본 영상 목록 표시 | **P2** | `useState` 배열 |

---

## 5. YouTube Data API v3 상세 설계

### 5.1 랜덤 영상 탐색 전략

YouTube API는 "진짜 랜덤 영상"을 직접 반환하는 엔드포인트가 없으므로, **멀티 키워드 풀 + 서버사이드 셔플** 전략을 사용합니다.

1. `lib/categories.ts`에 카테고리별 시드 키워드 배열 정의 (10~30개)
2. 요청마다 키워드 랜덤 선택 → `search.list` 호출
3. 반환된 결과(최대 50개)를 서버에서 **Fisher-Yates 셔플**
4. 셔플 결과를 Vercel KV에 **TTL 1시간** 캐싱
5. 클라이언트는 캐시 풀에서 순차 소비 → API 호출 최소화

### 5.2 카테고리 및 키워드 정의

| 카테고리 | categoryId | 시드 키워드 예시 |
|---|---|---|
| 🎵 음악 | `10` | live performance, acoustic cover, music video 2024 |
| 🎮 게임 | `20` | speedrun, game review, indie game, esports highlight |
| 😂 엔터테인먼트 | `24` | short film, comedy sketch, variety show |
| 📰 뉴스/시사 | `25` | documentary, world news, analysis |
| 🐾 동물/자연 | `15` | wildlife, cute animals, nature documentary |
| 🍳 요리 | `26` | recipe, cooking, street food, mukbang |
| 🔬 교육/과학 | `27` | how it works, science experiment, lecture |
| ✈️ 여행 | `19` | travel vlog, hidden gems, city tour |
| 💪 스포츠 | `17` | sports highlight, training, extreme sports |
| 🌐 전체 | — | (카테고리 없이 랜덤 키워드 선택) |

### 5.3 Route Handler 명세

**`GET /api/random-video`**

```ts
// Query Parameters
category?: string   // YouTube categoryId (없으면 전체)
exclude?: string    // 쉼표 구분 제외 영상 ID (중복 방지)

// Response
{
  videoId: string
  title: string
  channelTitle: string
  viewCount: string
  publishedAt: string
  thumbnail: string
}
```

**에러 처리**

- API 할당량 초과 `403` → `lib/fallback.ts` 큐레이션 JSON으로 자동 대체
- 임베드 불가 영상 → 자동 스킵 후 재시도 (최대 3회)
- 지역 제한 영상 → IFrame `onError` 이벤트 감지 후 다음 영상

---

## 6. Mantine UI 컴포넌트 설계

### 6.1 테마 설정 (`app/layout.tsx`)

```tsx
// 핵심 설정 포인트
<ColorSchemeScript defaultColorScheme="auto" />  // SSR 깜빡임 방지
<MantineProvider
  theme={{ primaryColor: 'blue' }}
  defaultColorScheme="auto"                       // OS 설정 따름
>
```

- `useLocalStorage("mantine-color-scheme")` → 사용자 선택 영속화
- `useMantineColorScheme()` → 토글 버튼에서 호출

### 6.2 컴포넌트 매핑

| UI 요소 | Mantine 컴포넌트 | 비고 |
|---|---|---|
| 상단 헤더 | `AppShell.Header` + `Group` | 로고 + 테마토글 + 즐겨찾기 |
| 카테고리 필터 | `Chip.Group` + `Chip` | 단일 선택, 가로 스크롤 |
| 랜덤/다음 버튼 | `Button` (gradient variant) | `size="xl"`, 아이콘 포함 |
| 영상 플레이어 | `AspectRatio` + `Box` | `ratio={16/9}`, max-width 제어 |
| 영상 정보 | `Card` + `Text` + `Badge` | 제목·채널·조회수·날짜 |
| 즐겨찾기 패널 | `Drawer` + `ScrollArea` + `Stack` | 오른쪽 슬라이드 패널 |
| 즐겨찾기 버튼 | `ActionIcon` (toggle) | 하트 아이콘, 색상 토글 |
| 공유 버튼 | `ActionIcon` + `notifications` | 복사 성공 알림 |
| 히스토리 | `Accordion` + `List` | 접을 수 있는 하단 패널 |
| 로딩 상태 | `Skeleton` + `LoadingOverlay` | 영상 로드 중 |
| 에러 상태 | `Alert` (color="red") | 재시도 버튼 포함 |
| 테마 토글 | `ActionIcon` + `useMantineColorScheme` | 달/해 아이콘 |

### 6.3 반응형 레이아웃

| 구간 | 플레이어 너비 | 특이사항 |
|---|---|---|
| 모바일 `< 768px` | 100% | 버튼 하단 fixed bar |
| 태블릿 `768~1200px` | 최대 720px | 여백 자동 |
| 데스크탑 `> 1200px` | 최대 960px | 좌우 여백 균등 |

---

## 7. 환경변수 및 보안

| 변수명 | 위치 | 용도 | 주의 |
|---|---|---|---|
| `YOUTUBE_API_KEY` | `.env.local` (서버) | Data API v3 인증 | **`NEXT_PUBLIC_` 절대 금지** |
| `UPSTASH_REDIS_URL` | `.env.local` (서버) | API 캐싱 (선택) | Vercel KV 대체 가능 |
| `UPSTASH_REDIS_TOKEN` | `.env.local` (서버) | Redis 인증 (선택) | 서버 전용 |
| `NEXT_PUBLIC_APP_URL` | `.env.local` | 공유 URL 생성 | 공개 가능 |

> ⚠️ **핵심 원칙:** YouTube API 키는 반드시 Route Handler 내부에서만 사용.
> `NEXT_PUBLIC_` 접두사로 클라이언트에 노출 시 즉시 키 도용 위험.

---

## 8. 개발 로드맵

### Phase 0 — 환경 세팅 (1~2일)

- [ ] Next.js 14 + Mantine v7 보일러플레이트 구성
- [ ] YouTube API 키 발급 및 Route Handler 테스트
- [ ] Vercel 배포 파이프라인 연결
- **완료 기준:** localhost 및 Vercel에서 API 응답 확인

### Phase 1 — MVP (1주)

- [ ] 랜덤 재생 + 다음 버튼 + 중복 방지
- [ ] 카테고리 필터 (`Chip.Group`)
- [ ] 영상 정보 표시 (제목·채널·조회수)
- [ ] 다크/라이트 토글
- **완료 기준:** 카테고리 선택 후 랜덤 재생 정상 동작

### Phase 2 — 사용자 기능 (1주)

- [ ] 즐겨찾기 (LocalStorage + `Drawer`)
- [ ] 공유하기 (클립보드 복사)
- [ ] 자동 연속재생
- [ ] 시청 히스토리 패널
- **완료 기준:** 즐겨찾기 저장·재생 완전 동작

### Phase 3 — 최적화 (3~5일)

- [ ] Vercel KV 캐싱 (API 절약)
- [ ] 임베드 불가 영상 자동 스킵
- [ ] 모바일 UX 개선
- [ ] OG 메타태그 (공유 미리보기)
- **완료 기준:** 10명 동시 사용 시 API 한도 내 유지

---

## 9. 비용 예상

| 항목 | 플랜 | 비용 | 비고 |
|---|---|---|---|
| YouTube Data API v3 | Google Cloud 무료 | **무료** | 10,000 유닛/일 한도 |
| YouTube IFrame API | 제한 없음 | **무료** | |
| Next.js 호스팅 | Vercel Hobby | **무료** | 상업적 이용 시 Pro $20/월 |
| Vercel KV (캐싱) | Hobby 포함 | **무료** | 256MB 한도 |
| 도메인 (선택) | Custom domain | $10~15/년 | 없으면 vercel.app 도메인 사용 |
| API 초과 시 | Google Cloud 유료 | $0.05/1,000건 | 캐싱으로 방지 가능 |

> 소규모 서비스 기준 총 비용: **월 $0** (캐싱 전략 적용 시 무료 한도 내 유지 가능)

---

## 10. 에러 처리

| 상황 | 감지 방법 | 처리 |
|---|---|---|
| 임베드 불가 (저작권/지역) | IFrame `onError` | 자동 스킵 → 다음 영상 (최대 3회) |
| API 할당량 초과 | HTTP `403` | `fallback.ts` 큐레이션 JSON으로 대체 |
| 영상 삭제됨 | IFrame Player State `-1` | 자동 다음 영상 |
| 네트워크 단절 | `fetch` catch | Mantine `Alert` + 재시도 버튼 |
| 세션 풀 소진 | 시청 ID 세트 == 전체 풀 | 풀 초기화 후 재탐색 |

---

## 11. 성공 지표 (KPI)

- 1회 방문당 평균 재생 영상 수 **≥ 3개**
- 세션 평균 체류 시간 **≥ 5분**
- 즐겨찾기 저장 비율 **≥ 10%** (재생 대비)
- 다음 버튼 클릭 간격 **≥ 60초**
- 임베드 불가 자동 스킵 성공률 **≥ 95%**
- API 일 할당량 사용률 **≤ 70%** (캐싱 후)

---

## 12. 향후 확장 아이디어

- Shorts 전용 모드 (60초 이하 필터)
- 언어별 필터 (한국어·영어·일본어 콘텐츠 구분)
- 영상 길이 필터 (< 5분 / 5~20분 / > 20분)
- 소규모 채널 발굴 모드 (구독자 10만 이하)
- AI 취향 학습 — 좋아요/싫어요 기반 점진적 필터링
- 친구와 같이 보기 — 공유 세션 (WebSocket)
- PWA 지원 — 홈 화면 추가, 오프라인 즐겨찾기
- Supabase 연동 — 크로스 디바이스 즐겨찾기 동기화

---

*이 문서는 살아있는 문서입니다. 개발 진행에 따라 지속 업데이트됩니다.*
*작성: Claude AI | v2.0 | 2026.03*
