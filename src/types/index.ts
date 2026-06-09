export interface Track {
  id: string;
  name: string; // Will fallback to filename if ID3 title is missing
  artist: string; // Will fallback to "Unknown Artist" if ID3 artist is missing
  albumArt?: string; // Base64 image data URL
  url: string; // Blob URL for playback
  file: File;
  isFavorite: boolean;
}

export interface PlayerState {
  currentTrackIndex: number;
  isPlaying: boolean;
  progress: number; // 0 to 1
  duration: number; // seconds
  currentTime: number; // seconds
  queue: Track[];
  isShuffle: boolean;
  repeatMode: 'none' | 'all' | 'one';
  volume: number; // 0 to 1
}
