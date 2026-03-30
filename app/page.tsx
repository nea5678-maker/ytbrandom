"use client";

import { useState, useCallback } from "react";
import {
  AppShell,
  Group,
  Text,
  Button,
  ActionIcon,
  Container,
  Stack,
  Alert,
  Badge,
  Accordion,
  List,
  ThemeIcon,
  Center,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconPlayerPlay,
  IconHeart,
  IconAlertCircle,
  IconHistory,
  IconBrandYoutube,
} from "@tabler/icons-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Player } from "@/components/Player";
import { VideoInfo } from "@/components/VideoInfo";
import { FavoriteDrawer } from "@/components/FavoriteDrawer";
import { useRandomVideo } from "@/hooks/useRandomVideo";
import { useFavorites } from "@/hooks/useFavorites";
import { YouTubeVideoItem } from "@/types/youtube";

export default function HomePage() {
  const region = "KR";
  const musicMode = "10";
  const [autoPlay, setAutoPlay] = useState(false);
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] =
    useDisclosure(false);

  const { video, loading, error, history, fetchNext } =
    useRandomVideo();
  const { favorites, addFavorite, removeFavorite, isFavorite } = useFavorites();

  const getRegionParam = () => (region === "KR" ? "KR" : undefined);

  const handleFetch = useCallback(() => {
    fetchNext(musicMode, getRegionParam());
  }, [fetchNext, musicMode, region]); // eslint-disable-line react-hooks/exhaustive-deps


  const handleEnded = useCallback(() => {
    if (autoPlay) fetchNext(musicMode, getRegionParam());
  }, [autoPlay, fetchNext, musicMode, region]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePlayerError = useCallback(
    (code: number) => {
      if ([101, 150, 5].includes(code)) {
        fetchNext(musicMode, getRegionParam());
      }
    },
    [fetchNext, musicMode, region] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleFavoriteToggle = useCallback(() => {
    if (!video) return;
    if (isFavorite(video.videoId)) {
      removeFavorite(video.videoId);
    } else {
      addFavorite(video);
    }
  }, [video, isFavorite, removeFavorite, addFavorite]);

  const handlePlayFromFavorite = useCallback(
    (_videoId: string) => {
      fetchNext(musicMode, getRegionParam());
    },
    [fetchNext, musicMode, region] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // 토글 + 재생 버튼 영역 (공통)
  const controlsSection = (
    <Stack gap="sm" align="center">

      <Group justify="center" gap="md">
        <Button
          size="xl"
          variant="gradient"
          gradient={{ from: "red", to: "orange" }}
          leftSection={<IconPlayerPlay size={22} />}
          loading={loading}
          onClick={handleFetch}
          disabled={loading}
        >
          랜덤 재생
        </Button>
      </Group>

      <Badge
        variant={autoPlay ? "filled" : "outline"}
        color="red"
        size="md"
        style={{ cursor: "pointer" }}
        onClick={() => setAutoPlay((v) => !v)}
      >
        자동 연속재생 {autoPlay ? "ON" : "OFF"}
      </Badge>
    </Stack>
  );

  return (
    <>
      <AppShell header={{ height: 56 }} padding="md">
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between">
            <Group gap="xs">
              <IconBrandYoutube size={28} color="red" />
              <Text fw={700} size="lg">
                유투브 랜덤재생기
              </Text>
            </Group>
            <Group gap="xs">
              <ActionIcon
                variant="default"
                size="lg"
                aria-label="즐겨찾기"
                onClick={openDrawer}
              >
                <IconHeart size={18} />
              </ActionIcon>
              <ThemeToggle />
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Main>
          <Container size="lg">
            {!video ? (
              /* 초기 상태: 버튼 중앙 배치 */
              <Center style={{ minHeight: "calc(100vh - 120px)" }}>
                <Stack gap="lg" align="center">
                  <Stack gap={4} align="center">
                    <Text size="xl" fw={700}>
                      무엇을 볼지 모르겠다면?
                    </Text>
                    <Text c="dimmed" size="sm">
                      버튼 하나로 랜덤 유튜브 영상을 재생합니다
                    </Text>
                  </Stack>
                  {error && (
                    <Alert
                      icon={<IconAlertCircle size={16} />}
                      color="red"
                      variant="light"
                    >
                      {error}
                    </Alert>
                  )}
                  {controlsSection}
                </Stack>
              </Center>
            ) : (
              /* 영상 재생 중 */
              <Stack gap="md">
                <Player
                  videoId={video.videoId}
                  loading={loading}
                  onEnded={handleEnded}
                  onError={handlePlayerError}
                />

                {error && (
                  <Alert
                    icon={<IconAlertCircle size={16} />}
                    color="red"
                    variant="light"
                    withCloseButton
                  >
                    {error}
                  </Alert>
                )}

                <VideoInfo
                  video={video}
                  loading={loading}
                  isFavorite={isFavorite(video.videoId)}
                  onFavoriteToggle={handleFavoriteToggle}
                />

                {controlsSection}

                {history.length > 0 && (
                  <Accordion variant="separated">
                    <Accordion.Item value="history">
                      <Accordion.Control icon={<IconHistory size={16} />}>
                        시청 히스토리 ({history.length})
                      </Accordion.Control>
                      <Accordion.Panel>
                        <List size="sm" spacing="xs">
                          {history.map((v: YouTubeVideoItem) => (
                            <List.Item
                              key={v.videoId}
                              icon={
                                <ThemeIcon color="red" size={20} radius="xl">
                                  <IconBrandYoutube size={12} />
                                </ThemeIcon>
                              }
                            >
                              <Text size="sm" lineClamp={1}>
                                {v.title}
                              </Text>
                              <Text size="xs" c="dimmed">
                                {v.channelTitle}
                              </Text>
                            </List.Item>
                          ))}
                        </List>
                      </Accordion.Panel>
                    </Accordion.Item>
                  </Accordion>
                )}
              </Stack>
            )}
          </Container>
        </AppShell.Main>
      </AppShell>

      <FavoriteDrawer
        opened={drawerOpened}
        onClose={closeDrawer}
        favorites={favorites}
        onRemove={removeFavorite}
        onPlay={handlePlayFromFavorite}
      />
    </>
  );
}
