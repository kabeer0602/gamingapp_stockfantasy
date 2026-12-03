'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';

interface VoiceNotePlayerProps {
  src: string;
  isMe?: boolean;
}

export function VoiceNotePlayer({ src, isMe }: VoiceNotePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn('Audio playback error:', err);
          setIsPlaying(false);
        });
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || !isFinite(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Adaptive waveform bars
  const waveHeights = [25, 45, 60, 30, 85, 95, 70, 50, 40, 80, 100, 65, 45, 75, 90, 55, 35, 70];

  return (
    <div className="flex items-center gap-2 p-0.5 w-full min-w-[145px] sm:min-w-[190px] max-w-[260px]">
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Play / Pause Round Button */}
      <button
        type="button"
        onClick={togglePlay}
        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-xs touch-manipulation ${
          isMe
            ? 'bg-white text-blue-600 hover:bg-blue-50'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
        title={isPlaying ? 'Pause' : 'Play voice note'}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
        )}
      </button>

      {/* Waveform & Time Track */}
      <div className="flex-1 flex flex-col justify-center gap-0.5 min-w-0">
        {/* Animated Waveform Visualizer */}
        <div className="flex items-center gap-[2px] h-5 sm:h-6 px-0.5 relative overflow-hidden">
          {waveHeights.map((h, i) => {
            const barProgress = (i / waveHeights.length) * 100;
            const isPlayed = progressPercent >= barProgress;
            return (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={`w-[2.5px] sm:w-[3px] rounded-full transition-all duration-150 shrink-0 ${
                  isMe
                    ? isPlayed
                      ? 'bg-white'
                      : 'bg-white/40'
                    : isPlayed
                    ? 'bg-blue-600'
                    : 'bg-slate-300'
                } ${isPlaying && isPlayed ? 'animate-pulse' : ''}`}
              />
            );
          })}
        </div>

        {/* Time info & Scrubber */}
        <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono leading-none px-0.5">
          <span className={isMe ? 'text-white/90' : 'text-slate-500'}>
            {formatTime(currentTime > 0 ? currentTime : duration)}
          </span>
          <span className={`flex items-center gap-0.5 ${isMe ? 'text-white/70' : 'text-slate-400'}`}>
            <Volume2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            <span className="hidden xs:inline">Voice</span>
          </span>
        </div>
      </div>
    </div>
  );
}
