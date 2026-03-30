"use client";

import {
  Drawer,
  ScrollArea,
  Stack,
  Group,
  Text,
  ActionIcon,
  Image,
  Box,
  Center,
} from "@mantine/core";
import { IconTrash, IconPlayerPlay } from "@tabler/icons-react";
import { Favorite } from "@/hooks/useFavorites";
import { formatRelativeTime } from "@/lib/youtube";

interface Props {
  opened: boolean;
  onClose: () => void;
  favorites: Favorite[];
  onRemove: (videoId: string) => void;
  onPlay: (videoId: string) => void;
}

export function FavoriteDrawer({
  opened,
  onClose,
  favorites,
  onRemove,
  onPlay,
}: Props) {
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={`즐겨찾기 (${favorites.length})`}
      position="right"
      size="md"
    >
      {favorites.length === 0 ? (
        <Center h={200}>
          <Text c="dimmed" size="sm">
            아직 즐겨찾기한 영상이 없습니다.
          </Text>
        </Center>
      ) : (
        <ScrollArea h="calc(100vh - 80px)">
          <Stack gap="sm">
            {favorites.map((fav) => (
              <Group key={fav.videoId} gap="sm" wrap="nowrap" align="flex-start">
                <Box style={{ flexShrink: 0 }}>
                  <Image
                    src={fav.thumbnail}
                    alt={fav.title}
                    w={100}
                    radius="sm"
                    style={{ aspectRatio: "16/9", objectFit: "cover" }}
                  />
                </Box>
                <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Text size="sm" fw={500} lineClamp={2}>
                    {fav.title}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {fav.channelTitle}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {formatRelativeTime(fav.savedAt)} 저장
                  </Text>
                </Stack>
                <Group gap={4} style={{ flexShrink: 0 }}>
                  <ActionIcon
                    variant="subtle"
                    color="blue"
                    size="sm"
                    aria-label="재생"
                    onClick={() => {
                      onPlay(fav.videoId);
                      onClose();
                    }}
                  >
                    <IconPlayerPlay size={14} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    size="sm"
                    aria-label="삭제"
                    onClick={() => onRemove(fav.videoId)}
                  >
                    <IconTrash size={14} />
                  </ActionIcon>
                </Group>
              </Group>
            ))}
          </Stack>
        </ScrollArea>
      )}
    </Drawer>
  );
}
