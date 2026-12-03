"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lottie, type LottieHandle } from "lottie-react";

interface LottiePlayerClientProps {
  animationUrl: string;
  loop?: boolean;
  speed?: number;
  progress?: number | null;
  className?: string;
}

const animationCache = new Map<string, Record<string, unknown>>();

export function LottiePlayerClient({
  animationUrl,
  loop = true,
  speed = 1,
  progress = null,
  className = "",
}: LottiePlayerClientProps) {
  const lottieRef = useRef<LottieHandle>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(() =>
    animationCache.has(animationUrl) ? animationUrl : null
  );
  const [animationData, setAnimationData] = useState<Record<
    string,
    unknown
  > | null>(() => animationCache.get(animationUrl) ?? null);

  useEffect(() => {
    const cached = animationCache.get(animationUrl);
    if (cached) {
      let cancelled = false;
      Promise.resolve().then(() => {
        if (!cancelled) {
          setAnimationData(cached);
          setLoadedUrl(animationUrl);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    let active = true;
    fetch(animationUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (!active || !data) return;
        animationCache.set(animationUrl, data);
        setAnimationData(data);
        setLoadedUrl(animationUrl);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [animationUrl]);

  useEffect(() => {
    const player = lottieRef.current;
    if (!player || loadedUrl !== animationUrl) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      player.pause();
      player.seek({ percent: 50 });
      return;
    }

    if (progress !== null && Number.isFinite(progress)) {
      const clamped = Math.max(0, Math.min(1, progress));
      player.pause();
      player.seek({ percent: Math.round(clamped * 100) });
    }
  }, [progress, loadedUrl, animationUrl]);

  if (!animationData || loadedUrl !== animationUrl) {
    return (
      <div
        className={`skeleton-shimmer h-full w-full rounded-2xl ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <Lottie
      key={animationUrl}
      src={animationData}
      lottieRef={lottieRef}
      loop={progress === null ? loop : false}
      autoplay={progress === null}
      speed={speed}
      className={className}
      style={{ width: "100%", height: "100%" }}
      subscriptions={{
        ready: () => {
          const player = lottieRef.current;
          if (!player) return;
          if (progress !== null && Number.isFinite(progress)) {
            const clamped = Math.max(0, Math.min(1, progress));
            player.pause();
            player.seek({ percent: Math.round(clamped * 100) });
          }
        },
      }}
    />
  );
}
