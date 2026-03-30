"use client";

import { useEffect, useRef } from "react";
import { AspectRatio, Box, Center, Loader } from "@mantine/core";
import Script from "next/script";

interface Props {
  videoId: string | null;
  loading?: boolean;
  onEnded?: () => void;
  onError?: (code: number) => void;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export function Player({ videoId, loading, onEnded, onError }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isApiReady = useRef(false);

  const initPlayer = (id: string) => {
    if (!containerRef.current) return;

    if (playerRef.current) {
      playerRef.current.loadVideoById(id);
      return;
    }

    playerRef.current = new window.YT.Player(containerRef.current, {
      videoId: id,
      playerVars: {
        autoplay: 1,
        rel: 0,
        modestbranding: 1,
      },
      events: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onStateChange: (e: any) => {
          if (e.data === window.YT.PlayerState.ENDED) {
            onEnded?.();
          }
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (e: any) => {
          onError?.(e.data);
        },
      },
    });
  };

  useEffect(() => {
    if (!videoId) return;

    if (isApiReady.current) {
      initPlayer(videoId);
    } else {
      window.onYouTubeIframeAPIReady = () => {
        isApiReady.current = true;
        initPlayer(videoId);
      };
    }
  }, [videoId]); // eslint-disable-line react-hooks/exhaustive-deps

  // API 이미 로드된 경우 처리
  useEffect(() => {
    if (window.YT?.Player) {
      isApiReady.current = true;
    }
  }, []);

  return (
    <>
      <Script
        src="https://www.youtube.com/iframe_api"
        strategy="afterInteractive"
        onLoad={() => {
          isApiReady.current = true;
        }}
      />
      <AspectRatio ratio={16 / 9} w="100%" maw={960} mx="auto">
        {loading && !videoId ? (
          <Center bg="dark.8" style={{ borderRadius: 8 }}>
            <Loader color="red" size="xl" />
          </Center>
        ) : (
          <Box
            ref={containerRef}
            style={{ borderRadius: 8, overflow: "hidden" }}
            w="100%"
            h="100%"
          />
        )}
      </AspectRatio>
    </>
  );
}
