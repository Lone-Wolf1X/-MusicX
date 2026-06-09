import { useState, useRef, useEffect, useCallback } from 'react';
import type { Track, PlayerState } from '../types';

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    currentTrackIndex: -1,
    isPlaying: false,
    progress: 0,
    duration: 0,
    currentTime: 0,
    queue: [],
  });

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const setAudioData = () => {
      setState((prev) => ({
        ...prev,
        duration: audio.duration,
      }));
    };

    const setAudioTime = () => {
      setState((prev) => ({
        ...prev,
        currentTime: audio.currentTime,
        progress: audio.currentTime / (audio.duration || 1),
      }));
    };

    const handleEnded = () => {
      setState((prev) => {
        const nextIndex = prev.currentTrackIndex + 1;
        if (nextIndex < prev.queue.length) {
          playTrack(prev.queue, nextIndex);
          return { ...prev, currentTrackIndex: nextIndex };
        }
        return { ...prev, isPlaying: false, currentTime: 0, progress: 0 };
      });
    };

    audio.addEventListener('loadeddata', setAudioData);
    audio.addEventListener('timeupdate', setAudioTime);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadeddata', setAudioData);
      audio.removeEventListener('timeupdate', setAudioTime);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, []);

  const playTrack = useCallback((queue: Track[], index: number) => {
    const audio = audioRef.current;
    if (!audio || !queue[index]) return;

    audio.src = queue[index].url;
    audio.play()
      .then(() => {
        setState((prev) => ({ ...prev, isPlaying: true, currentTrackIndex: index }));
      })
      .catch((err) => console.error("Playback failed:", err));
  }, []);

  const play = useCallback(() => {
    if (audioRef.current && state.currentTrackIndex !== -1) {
      audioRef.current.play();
      setState((prev) => ({ ...prev, isPlaying: true }));
    }
  }, [state.currentTrackIndex]);

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setState((prev) => ({ ...prev, isPlaying: false }));
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (state.isPlaying) pause();
    else play();
  }, [state.isPlaying, pause, play]);

  const nextTrack = useCallback(() => {
    if (state.currentTrackIndex < state.queue.length - 1) {
      const nextIndex = state.currentTrackIndex + 1;
      playTrack(state.queue, nextIndex);
      setState((prev) => ({ ...prev, currentTrackIndex: nextIndex }));
    }
  }, [state.currentTrackIndex, state.queue, playTrack]);

  const prevTrack = useCallback(() => {
    if (state.currentTrackIndex > 0) {
      const prevIndex = state.currentTrackIndex - 1;
      playTrack(state.queue, prevIndex);
      setState((prev) => ({ ...prev, currentTrackIndex: prevIndex }));
    }
  }, [state.currentTrackIndex, state.queue, playTrack]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setState((prev) => ({
        ...prev,
        currentTime: time,
        progress: time / (prev.duration || 1),
      }));
    }
  }, []);

  const loadFiles = useCallback((files: FileList | File[]) => {
    const newTracks: Track[] = Array.from(files)
      .filter((file) => file.type.startsWith('audio/'))
      .map((file) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name.replace(/\.[^/.]+$/, ""), // remove extension
        artist: "Unknown Artist",
        url: URL.createObjectURL(file),
        file,
      }));

    if (newTracks.length === 0) return;

    setState((prev) => {
      const newQueue = [...prev.queue, ...newTracks];
      // If nothing was playing, start playing the first new track
      if (prev.currentTrackIndex === -1) {
        playTrack(newQueue, 0);
        return { ...prev, queue: newQueue, currentTrackIndex: 0 };
      }
      return { ...prev, queue: newQueue };
    });
  }, [playTrack]);

  return {
    ...state,
    currentTrack: state.currentTrackIndex !== -1 ? state.queue[state.currentTrackIndex] : null,
    togglePlay,
    play,
    pause,
    playTrack: (index: number) => playTrack(state.queue, index),
    nextTrack,
    prevTrack,
    seek,
    loadFiles,
  };
}
