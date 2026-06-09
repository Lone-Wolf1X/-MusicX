export interface Track {
  id: string;
  name: string;
  artist: string;
  url: string; // Blob URL for playback
  file: File;
}

export interface PlayerState {
  currentTrackIndex: number;
  isPlaying: boolean;
  progress: number; // 0 to 1
  duration: number; // seconds
  currentTime: number; // seconds
  queue: Track[];
}
