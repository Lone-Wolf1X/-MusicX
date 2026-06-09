import React, { useRef } from 'react';
import { Music, Play, Pause, SkipForward, SkipBack, FolderOpen, Volume2, VolumeX, Shuffle, Repeat, Repeat1, Heart } from 'lucide-react';
import { useAudioPlayer } from './hooks/useAudioPlayer';

function formatTime(seconds: number): string {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const player = useAudioPlayer();

  const handleOpenFolder = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      player.loadFiles(e.target.files);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0f0f13] text-white">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
        accept="audio/*"
        // @ts-ignore
        webkitdirectory="true"
      />

      {/* Header */}
      <header className="glass p-6 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary shadow-[0_0_15px_rgba(139,92,246,0.3)]">
            <Music size={20} />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
            MusicX
          </h1>
        </div>
        <button
          onClick={handleOpenFolder}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
        >
          <FolderOpen size={18} />
          <span className="hidden sm:inline">Add Music</span>
        </button>
      </header>

      {/* Main Content (Library) */}
      <main className="flex-1 overflow-y-auto p-6 pb-32">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Your Library</h2>
          
          {player.queue.length === 0 ? (
            <div className="text-center py-20 text-white/50">
              <Music className="mx-auto mb-4 opacity-50" size={48} />
              <p>No songs loaded yet.</p>
              <button 
                onClick={handleOpenFolder}
                className="mt-6 px-6 py-3 rounded-full bg-primary hover:bg-primary-dark transition-colors font-medium text-white shadow-lg"
              >
                Open Music Folder
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {player.queue.map((track, index) => {
                const isActive = player.currentTrackIndex === index;
                return (
                  <div
                    key={track.id}
                    className={`flex items-center gap-4 p-3 rounded-xl transition-all group ${
                      isActive ? 'bg-primary/10 border border-primary/30 shadow-[0_0_10px_rgba(139,92,246,0.1)]' : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {/* Track Art or Icon */}
                    <div 
                      onClick={() => { if (!isActive) player.playTrack(index); }}
                      className={`w-12 h-12 rounded-md overflow-hidden flex items-center justify-center shrink-0 cursor-pointer ${
                        isActive ? 'bg-primary text-white shadow-md' : 'bg-white/5 text-white/50'
                      }`}
                    >
                      {track.albumArt ? (
                        <img src={track.albumArt} alt="Album Art" className="w-full h-full object-cover" />
                      ) : (
                        isActive && player.isPlaying ? <Volume2 size={20} className="animate-pulse" /> : <Music size={20} />
                      )}
                    </div>

                    {/* Track Info */}
                    <div 
                      onClick={() => { if (!isActive) player.playTrack(index); }}
                      className="flex-1 overflow-hidden cursor-pointer"
                    >
                      <h4 className={`font-medium truncate ${isActive ? 'text-primary' : 'text-white'}`}>
                        {track.name}
                      </h4>
                      <p className="text-sm text-white/50 truncate">{track.artist}</p>
                    </div>

                    {/* Favorite Button */}
                    <button 
                      onClick={() => player.toggleFavorite(track.id)}
                      className={`p-2 rounded-full transition-colors ${track.isFavorite ? 'text-pink-500' : 'text-white/20 hover:text-white/50 opacity-0 group-hover:opacity-100'}`}
                    >
                      <Heart size={20} fill={track.isFavorite ? "currentColor" : "none"} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Player Bar */}
      {player.currentTrack && (
        <div className="fixed bottom-0 left-0 right-0 glass border-t border-white/5 p-4 pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            
            {/* Track Info */}
            <div className="flex items-center gap-3 flex-1 w-full sm:w-auto overflow-hidden">
              <div className="w-14 h-14 bg-gradient-to-br from-primary/80 to-purple-600/80 rounded-md flex items-center justify-center shrink-0 shadow-lg overflow-hidden border border-white/10">
                {player.currentTrack.albumArt ? (
                   <img src={player.currentTrack.albumArt} alt="Album Art" className="w-full h-full object-cover" />
                ) : (
                   <Music className="text-white/80" size={24} />
                )}
              </div>
              <div className="overflow-hidden pr-2">
                <h3 className="font-semibold truncate text-white">{player.currentTrack.name}</h3>
                <p className="text-xs text-white/60 truncate">{player.currentTrack.artist}</p>
              </div>
              <button 
                onClick={() => player.toggleFavorite(player.currentTrack!.id)}
                className={`ml-2 p-1 transition-colors ${player.currentTrack.isFavorite ? 'text-pink-500' : 'text-white/30 hover:text-white/70'}`}
              >
                <Heart size={18} fill={player.currentTrack.isFavorite ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Controls */}
            <div className="flex flex-col items-center flex-1 w-full max-w-md">
              <div className="flex items-center gap-4 sm:gap-6">
                <button 
                  onClick={player.toggleShuffle}
                  className={`transition ${player.isShuffle ? 'text-primary' : 'text-white/50 hover:text-white/80'}`}
                >
                  <Shuffle size={18} />
                </button>
                <button 
                  onClick={player.prevTrack}
                  className="text-white/70 hover:text-white transition hover:scale-110"
                >
                  <SkipBack size={24} />
                </button>
                <button 
                  onClick={player.togglePlay}
                  className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                >
                  {player.isPlaying ? (
                    <Pause className="fill-black" size={20} />
                  ) : (
                    <Play className="ml-1 fill-black" size={20} />
                  )}
                </button>
                <button 
                  onClick={player.nextTrack}
                  className="text-white/70 hover:text-white transition hover:scale-110"
                >
                  <SkipForward size={24} />
                </button>
                <button 
                  onClick={player.toggleRepeat}
                  className={`transition ${player.repeatMode !== 'none' ? 'text-primary' : 'text-white/50 hover:text-white/80'}`}
                >
                  {player.repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                </button>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full flex items-center gap-3 mt-3">
                <span className="text-xs text-white/50 w-10 text-right font-mono">{formatTime(player.currentTime)}</span>
                <div 
                  className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden cursor-pointer relative group"
                  onClick={(e) => {
                    const bounds = e.currentTarget.getBoundingClientRect();
                    const percent = (e.clientX - bounds.left) / bounds.width;
                    player.seek(percent * player.duration);
                  }}
                >
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-purple-500 relative group-hover:from-primary-dark group-hover:to-purple-600 transition-all" 
                    style={{ width: `${player.progress * 100}%` }}
                  >
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 shadow-md"></div>
                  </div>
                </div>
                <span className="text-xs text-white/50 w-10 font-mono">{formatTime(player.duration)}</span>
              </div>
            </div>

            {/* Volume Control */}
            <div className="flex-1 hidden md:flex justify-end gap-3 items-center">
              <button onClick={() => player.setVolume(player.volume === 0 ? 1 : 0)} className="text-white/50 hover:text-white transition">
                {player.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <div 
                className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden cursor-pointer group"
                onClick={(e) => {
                  const bounds = e.currentTarget.getBoundingClientRect();
                  const percent = (e.clientX - bounds.left) / bounds.width;
                  player.setVolume(percent);
                }}
              >
                <div 
                  className="h-full bg-white/50 group-hover:bg-primary transition-colors relative"
                  style={{ width: `${player.volume * 100}%` }}
                ></div>
              </div>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
