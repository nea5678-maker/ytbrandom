"use client";

import {
  Card,
  Group,
  Text,
  Badge,
  ActionIcon,
  Skeleton,
  Stack,
} from "@mantine/core";
import { IconHeart, IconHeartFilled, IconShare } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { YouTubeVideoItem } from "@/types/youtube";
import { formatViewCount, formatRelativeTime } from "@/lib/youtube";

interface Props {
  video: YouTubeVideoItem | null;
  loading?: boolean;
  isFavorite?: boolean;
  onFavoriteToggle?: () => void;
}

export function VideoInfo({
  video,
  loading,
  isFavorite,
  onFavoriteToggle,
}: Props) {
  const handleShare = () => {
    if (!video) return;
    navigator.clipboard
      .writeText(`https://youtu.be/${video.videoId}`)
      .then(() => {
        notifications.show({
          message: "링크가 클립보드에 복사되었습니다!",
          color: "green",
          autoClose: 2000,
        });
      });
  };

  if (loading || !video) {
    return (
      <Card withBorder radius="md" w="100%" maw={960} mx="auto" mt="md">
        <Stack gap="xs">
          <Skeleton height={20} radius="sm" />
          <Skeleton height={16} width="60%" radius="sm" />
          <Group gap="xs">
            <Skeleton height={20} width={80} radius="xl" />
            <Skeleton height={20} width={80} radius="xl" />
          </Group>
        </Stack>
      </Card>
    );
  }

  return (
    <Card withBorder radius="md" w="100%" maw={960} mx="auto" mt="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={600} size="md" lineClamp={2}>
            {video.title}
          </Text>
          <Text c="dimmed" size="sm">
            {video.channelTitle}
          </Text>
          <Group gap="xs" mt={4}>
            <Badge variant="light" color="blue" size="sm">
              조회수 {formatViewCount(video.viewCount)}
            </Badge>
            <Badge variant="light" color="gray" size="sm">
              {formatRelativeTime(video.publishedAt)}
            </Badge>
          </Group>
        </Stack>
        <Group gap="xs" align="center">
          <ActionIcon
            variant="subtle"
            color={isFavorite ? "red" : "gray"}
            size="lg"
            aria-label="즐겨찾기"
            onClick={onFavoriteToggle}
          >
            {isFavorite ? <IconHeartFilled size={20} /> : <IconHeart size={20} />}
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            aria-label="공유"
            onClick={handleShare}
          >
            <IconShare size={20} />
          </ActionIcon>
        </Group>
      </Group>
    </Card>
  );
}
