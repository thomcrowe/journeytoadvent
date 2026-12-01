'use client'

import { useEffect, useRef, useState } from 'react'
import { track } from '@/lib/analytics'

/**
 * Audio-style hymn player. Nothing from YouTube loads until the reader presses
 * play. Then a privacy-enhanced (youtube-nocookie) player loads, and our own
 * play/pause button and progress bar drive it through the IFrame API.
 *
 * YouTube's terms require the embedded player to stay visible at 200x200 or
 * larger, so the video sits in a small 200px square beside the controls
 * instead of being hidden. It reads as cover art, not a video.
 */

type YTPlayer = {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  destroy(): void
}

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string
      videoId: string
      width?: string | number
      height?: string | number
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (e: { target: YTPlayer }) => void
        onStateChange?: (e: { data: number; target: YTPlayer }) => void
      }
    },
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT!)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    document.head.appendChild(s)
  })
  return apiPromise
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// YT.PlayerState values
const ENDED = 0
const PLAYING = 1

export function ListenBar({
  youtubeId,
  label,
  duration,
  hymnTitle,
  dayNumber,
}: {
  youtubeId: string
  label?: string
  duration?: string
  hymnTitle: string
  dayNumber?: number
}) {
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [total, setTotal] = useState(0)
  const mountRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayer | null>(null)

  // Create the player once the reader has pressed play.
  useEffect(() => {
    if (!started || !mountRef.current) return
    let cancelled = false
    const el = document.createElement('div')
    mountRef.current.appendChild(el)
    loadYouTubeApi().then((YT) => {
      if (cancelled) return
      playerRef.current = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com',
        videoId: youtubeId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, controls: 0, disablekb: 1, iv_load_policy: 3 },
        events: {
          onReady: (e) => {
            setTotal(e.target.getDuration())
            e.target.playVideo()
          },
          onStateChange: (e) => {
            setPlaying(e.data === PLAYING)
            if (e.data === PLAYING) setTotal(e.target.getDuration())
            if (e.data === ENDED) setTime(e.target.getDuration())
          },
        },
      })
    })
    return () => {
      cancelled = true
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [started, youtubeId])

  // Keep the progress bar moving while playing.
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      const p = playerRef.current
      if (p) setTime(p.getCurrentTime())
    }, 250)
    return () => window.clearInterval(id)
  }, [playing])

  function toggle() {
    if (!started) {
      track('recording_played', { dayNumber, hymn: hymnTitle, youtubeId })
      setStarted(true)
      return
    }
    const p = playerRef.current
    if (!p) return
    if (playing) p.pauseVideo()
    else p.playVideo()
  }

  const meta = [label, duration].filter(Boolean).join(' · ')
  const pct = total > 0 ? Math.min(100, (time / total) * 100) : 0

  return (
    <div className="border border-rule bg-paper-raised">
      <div className="flex flex-wrap items-center gap-4 px-[18px] py-[14px]">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? `Pause ${hymnTitle}` : `Play recording of ${hymnTitle}`}
          aria-pressed={playing}
          className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-rubric hover:bg-rubric-hover"
        >
          {playing ? (
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M2 1h3v14H2zM9 1h3v14H9z" fill="var(--paper)" /></svg>
          ) : (
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M2 1 L13 8 L2 15 Z" fill="var(--paper)" /></svg>
          )}
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="text-[18px] leading-snug">Listen to the hymn</div>
          {started ? (
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[15px] tabular-nums leading-snug text-ink-muted">{clock(time)}</span>
              <input
                type="range"
                min={0}
                max={total || 1}
                step={1}
                value={Math.min(time, total || 1)}
                onChange={(e) => {
                  const t = Number(e.target.value)
                  setTime(t)
                  playerRef.current?.seekTo(t, true)
                }}
                aria-label="Seek"
                className="h-1 min-w-0 flex-1 cursor-pointer accent-rubric"
                style={{ background: `linear-gradient(to right, var(--rubric) ${pct}%, var(--rule) ${pct}%)` }}
              />
              <span className="text-[15px] tabular-nums leading-snug text-ink-muted">{clock(total)}</span>
            </div>
          ) : (
            meta && <div className="text-[15px] leading-snug text-ink-muted">{meta}</div>
          )}
        </div>
      </div>
      {started && (
        <div className="flex items-center gap-4 border-t border-rule px-[18px] py-[14px]">
          <div ref={mountRef} className="size-[200px] shrink-0 overflow-hidden bg-ink [&>iframe]:size-full" />
          <p className="hidden text-[15px] italic leading-snug text-ink-muted sm:block">
            Playing from YouTube. You can keep reading while the hymn plays.
          </p>
        </div>
      )}
    </div>
  )
}
