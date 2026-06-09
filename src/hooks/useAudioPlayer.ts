import { useState, useRef, useEffect, useCallback } from 'react';
import type { Track, PlayerState } from '../types';
import * as jsmediatags from 'jsmediatags';

const parseTags = (file: File): Promise<{ title?: string; artist?: string; albumArt?: string }> => {
  return new Promise((resolve) => {
    jsmediatags.read(file, {
      onSuccess: (tag) => {
        const tags = tag.tags;
        let albumArt: string | undefined = undefined;
        if (tags.picture) {
          let base64String = "";
          for (let i = 0; i < tags.picture.data.length; i++) {
              base64String += String.fromCharCode(tags.picture.data[i]);
          }
          albumArt = `data:${tags.picture.format};base64,${btoa(base64String)}`;
        }
        resolve({
          title: tags.title,
          artist: tags.artist,
          albumArt
        });
      },
      onError: () => {
        resolve({});
      }
    });
  });
};

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    currentTrackIndex: -1,
    isPlaying: false,
    progress: 0,
    duration: 0,
    currentTime: 0,
    queue: [],
    isShuffle: false,
    repeatMode: 'none',
    volume: 1,
  });

  // Keep a ref of state for event listeners
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Apply volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = state.volume;
    }
  }, [state.volume]);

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
      const currentState = stateRef.current;
      
      if (currentState.repeatMode === 'one') {
        // Repeat current track
        audio.currentTime = 0;
        audio.play();
        return;
      }

      let nextIndex = currentState.currentTrackIndex + 1;

      if (currentState.isShuffle) {
        // Random track
        nextIndex = Math.floor(Math.random() * currentState.queue.length);
      } else if (nextIndex >= currentState.queue.length) {
        // End of queue
        if (currentState.repeatMode === 'all') {
          nextIndex = 0;
        } else {
          setState((prev) => ({ ...prev, isPlaying: false, currentTime: 0, progress: 0 }));
          return;
        }
      }

      if (currentState.queue[nextIndex]) {
        playTrack(currentState.queue, nextIndex);
        setState((prev) => ({ ...prev, currentTrackIndex: nextIndex }));
      }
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
  }, [playTrack]);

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
    let nextIndex = state.currentTrackIndex + 1;
    
    if (state.isShuffle) {
      nextIndex = Math.floor(Math.random() * state.queue.length);
    } else if (nextIndex >= state.queue.length) {
      if (state.repeatMode === 'all') {
        nextIndex = 0;
      } else {
        return; // At the end, no repeat
      }
    }
    
    playTrack(state.queue, nextIndex);
    setState((prev) => ({ ...prev, currentTrackIndex: nextIndex }));
  }, [state.currentTrackIndex, state.queue, state.isShuffle, state.repeatMode, playTrack]);

  const prevTrack = useCallback(() => {
    let prevIndex = state.currentTrackIndex - 1;
    if (state.currentTime > 3) {
      // If played for more than 3 seconds, restart current track
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    
    if (prevIndex < 0) {
      if (state.repeatMode === 'all') {
        prevIndex = state.queue.length - 1;
      } else {
        prevIndex = 0;
      }
    }
    
    playTrack(state.queue, prevIndex);
    setState((prev) => ({ ...prev, currentTrackIndex: prevIndex }));
  }, [state.currentTrackIndex, state.queue, state.currentTime, state.repeatMode, playTrack]);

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

  const setVolume = useCallback((volume: number) => {
    setState((prev) => ({ ...prev, volume: Math.max(0, Math.min(1, volume)) }));
  }, []);

  const toggleShuffle = useCallback(() => {
    setState((prev) => ({ ...prev, isShuffle: !prev.isShuffle }));
  }, []);

  const toggleRepeat = useCallback(() => {
    setState((prev) => {
      const nextMode = prev.repeatMode === 'none' ? 'all' : prev.repeatMode === 'all' ? 'one' : 'none';
      return { ...prev, repeatMode: nextMode };
    });
  }, []);

  const toggleFavorite = useCallback((trackId: string) => {
    setState((prev) => ({
      ...prev,
      queue: prev.queue.map(t => t.id === trackId ? { ...t, isFavorite: !t.isFavorite } : t)
    }));
  }, []);

  const loadFiles = useCallback((files: FileList | File[]) => {
    const audioFiles = Array.from(files).filter((file) => file.type.startsWith('audio/'));
    if (audioFiles.length === 0) return;

    // Initially load with fallback names so UI doesn't block
    const newTracks: Track[] = audioFiles.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Unknown Artist",
      url: URL.createObjectURL(file),
      file,
      isFavorite: false,
    }));

    setState((prev) => {
      const newQueue = [...prev.queue, ...newTracks];
      if (prev.currentTrackIndex === -1) {
        playTrack(newQueue, 0);
        return { ...prev, queue: newQueue, currentTrackIndex: 0 };
      }
      return { ...prev, queue: newQueue };
    });

    // Async parse ID3 tags
    newTracks.forEach(async (track) => {
      const tags = await parseTags(track.file);
      if (tags.title || tags.artist || tags.albumArt) {
        setState((prev) => ({
          ...prev,
          queue: prev.queue.map(t => {
            if (t.id === track.id) {
              return {
                ...t,
                name: tags.title || t.name,
                artist: tags.artist || t.artist,
                albumArt: tags.albumArt,
              };
            }
            return t;
          })
        }));
      }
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
    setVolume,
    toggleShuffle,
    toggleRepeat,
    toggleFavorite,
    loadFiles,
  };
}
