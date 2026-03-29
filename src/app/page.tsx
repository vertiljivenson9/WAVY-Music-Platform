"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Search, Upload, Trash2, X, Music, Download, Disc3,
  Settings, Plus, Lock, ListMusic, GripVertical,
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────── */
interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string; // data:image/...
  audio: string; // data:audio/...
  duration: number;
  addedAt: number;
}

/* ─── IndexedDB ─────────────────────────────────────── */
const DB_NAME = "wavy_music";
const DB_VERSION = 1;
const STORE = "songs";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllSongs(): Promise<Song[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Song[]);
    req.onerror = () => reject(req.error);
  });
}

async function saveSong(song: Song): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).put(song);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function deleteSongDB(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function getAudioDuration(src: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio(src);
    audio.onloadedmetadata = () => resolve(audio.duration);
    audio.onerror = () => resolve(0);
  });
}

const DEFAULT_COVER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%23663399'/%3E%3Cstop offset='100%25' stop-color='%23cc3366'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='300' height='300' fill='url(%23g)'/%3E%3Ctext x='150' y='170' text-anchor='middle' fill='white' font-size='80' opacity='0.3'%3E%E2%99%AA%3C/text%3E%3C/svg%3E";

/* ─── Helpers ───────────────────────────────────────── */
function formatTime(sec: number) {
  if (!sec || sec <= 0 || !isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/* ─── Upload Modal ──────────────────────────────────── */
function UploadModal({ open, onClose, onUploaded }: { open: boolean; onClose: () => void; onUploaded: () => void }) {
  const [form, setForm] = useState({ title: "", artist: "", album: "" });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile || !form.title) return;
    setLoading(true);
    setProgress("Procesando audio...");

    try {
      const [audioBase64, coverBase64] = await Promise.all([
        fileToBase64(audioFile),
        coverFile ? fileToBase64(coverFile) : Promise.resolve(DEFAULT_COVER),
      ]);

      setProgress("Obteniendo duración...");
      const duration = await getAudioDuration(audioBase64);

      const song: Song = {
        id: crypto.randomUUID(),
        title: form.title,
        artist: form.artist || "Desconocido",
        album: form.album,
        cover: coverBase64,
        audio: audioBase64,
        duration,
        addedAt: Date.now(),
      };

      setProgress("Guardando...");
      await saveSong(song);

      setForm({ title: "", artist: "", album: "" });
      setAudioFile(null);
      setCoverFile(null);
      onUploaded();
      onClose();
    } catch (err) {
      console.error(err);
      setProgress("Error al subir");
    }
    setLoading(false);
    setProgress("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            className="relative w-full max-w-md bg-[#161616] rounded-2xl border border-white/10 p-6 max-h-[90vh] overflow-y-auto"
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-1 hover:bg-white/5 rounded-lg z-10">
              <X className="h-5 w-5 text-white/40" />
            </button>
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Plus className="h-5 w-5 text-pink-500" /> Agregar Canción
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Título de la canción *" required
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 transition-colors"
              />
              <input
                value={form.artist} onChange={(e) => setForm({ ...form, artist: e.target.value })}
                placeholder="Artista"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 transition-colors"
              />
              <input
                value={form.album} onChange={(e) => setForm({ ...form, album: e.target.value })}
                placeholder="Álbum (opcional)"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 transition-colors"
              />
              {/* Audio drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith("audio/")) setAudioFile(f); }}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${dragOver ? "border-pink-500 bg-pink-500/5" : "border-white/10 hover:border-white/20"}`}
              >
                <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} className="hidden" id="audio-input" />
                <label htmlFor="audio-input" className="cursor-pointer">
                  <Music className={`h-8 w-8 mx-auto mb-2 ${audioFile ? "text-pink-500" : "text-white/20"}`} />
                  <p className="text-sm text-white/40">
                    {audioFile ? audioFile.name : "Arrastra o haz clic para subir audio (MP3) *"}
                  </p>
                  {audioFile && <p className="text-xs text-white/20 mt-1">{(audioFile.size / (1024 * 1024)).toFixed(1)} MB</p>}
                </label>
              </div>
              {/* Cover */}
              <div className="border border-dashed border-white/10 rounded-xl p-4 text-center hover:border-white/20 transition-colors">
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="hidden" id="cover-input" />
                <label htmlFor="cover-input" className="cursor-pointer block">
                  <Disc3 className={`h-6 w-6 mx-auto mb-1 ${coverFile ? "text-pink-500" : "text-white/20"}`} />
                  <p className="text-xs text-white/30">{coverFile ? coverFile.name : "Portada (opcional)"}</p>
                </label>
              </div>
              {progress && <p className="text-xs text-pink-400/60 text-center">{progress}</p>}
              <button
                type="submit" disabled={loading || !audioFile || !form.title}
                className="w-full py-3 bg-gradient-to-r from-pink-600 to-purple-600 rounded-xl font-bold text-white hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {loading ? progress || "Subiendo..." : "Subir Canción"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── Audio Player ──────────────────────────────────── */
function AudioPlayer({
  song, isPlaying, onPlayPause, onNext, onPrev,
}: {
  song: Song | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setTime(audio.currentTime);
    const onDur = () => setDuration(audio.duration);
    const onEnd = () => onNext();
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onDur);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onDur);
      audio.removeEventListener("ended", onEnd);
    };
  }, [onNext]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song) return;
    audio.src = song.audio;
    audio.volume = muted ? 0 : volume;
    if (isPlaying) audio.play().catch(() => {});
    else audio.pause();
  }, [song, isPlaying, volume, muted]);

  useEffect(() => {
    if (duration > 0) setProgress((time / duration) * 100);
  }, [time, duration]);

  const seek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (audioRef.current) audioRef.current.currentTime = pct * duration;
  }, [duration]);

  const handleDownload = () => {
    if (!song) return;
    const link = document.createElement("a");
    link.href = song.audio;
    link.download = `${song.artist} - ${song.title}.mp3`;
    link.click();
  };

  if (!song) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#111]/90 backdrop-blur-xl border-t border-white/5">
        <div className="flex items-center justify-center h-20">
          <p className="text-white/20 text-sm">Selecciona una canción para reproducir</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#111]/95 backdrop-blur-xl border-t border-white/5">
      <audio ref={audioRef} preload="metadata" />
      {/* Progress bar top */}
      <div onClick={seek} className="group relative h-1 cursor-pointer hover:h-2 transition-all">
        <div className="absolute inset-0 bg-white/5" />
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-pink-500 to-purple-500 transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="flex items-center gap-4 px-4 sm:px-6 py-3 max-w-7xl mx-auto">
        {/* Song info */}
        <div className="flex items-center gap-3 min-w-0 w-1/3">
          <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
            <img src={song.cover} alt="" className="w-full h-full object-cover" />
            {isPlaying && (
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <div className="flex gap-[2px] items-end h-4">
                  {[1, 2, 3].map((i) => (
                    <motion.div key={i} className="w-[3px] bg-pink-500 rounded-full"
                      animate={{ height: ["40%", "100%", "60%", "80%", "40%"] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{song.title}</p>
            <p className="text-xs text-white/40 truncate">{song.artist}</p>
          </div>
        </div>
        {/* Controls */}
        <div className="flex flex-col items-center gap-1 w-1/3">
          <div className="flex items-center gap-4">
            <button onClick={onPrev} className="p-1.5 hover:bg-white/5 rounded-full transition-colors"><SkipBack className="h-4 w-4 text-white/60" /></button>
            <button onClick={onPlayPause} className="w-10 h-10 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform">
              {isPlaying ? <Pause className="h-4 w-4 text-black" /> : <Play className="h-4 w-4 text-black ml-0.5" />}
            </button>
            <button onClick={onNext} className="p-1.5 hover:bg-white/5 rounded-full transition-colors"><SkipForward className="h-4 w-4 text-white/60" /></button>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/30 w-full max-w-xs">
            <span className="w-10 text-right tabular-nums">{formatTime(time)}</span>
            <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden cursor-pointer" onClick={seek}>
              <div className="h-full bg-white/40 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="w-10 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>
        {/* Right */}
        <div className="hidden sm:flex items-center justify-end gap-3 w-1/3">
          <button onClick={() => setMuted(!muted)} className="p-1.5 hover:bg-white/5 rounded-full transition-colors">
            {muted ? <VolumeX className="h-4 w-4 text-white/40" /> : <Volume2 className="h-4 w-4 text-white/40" />}
          </button>
          <input type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume}
            onChange={(e) => { setVolume(parseFloat(e.target.value)); setMuted(false); }}
            className="w-20"
          />
          <button onClick={handleDownload} className="p-2 bg-pink-500/10 hover:bg-pink-500/20 rounded-lg transition-colors" title="Descargar">
            <Download className="h-4 w-4 text-pink-500" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── MAIN PAGE ─────────────────────────────────────── */
export default function HomePage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [filtered, setFiltered] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [search, setSearch] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [showAdmin, setShowAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchSongs = useCallback(async () => {
    try {
      const data = await getAllSongs();
      setSongs(data);
      setFiltered(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchSongs(); }, [fetchSongs]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(songs.filter((s) =>
      s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q) || s.album.toLowerCase().includes(q)
    ));
  }, [search, songs]);

  const playSong = (song: Song) => {
    if (currentSong?.id === song.id) setIsPlaying(!isPlaying);
    else { setCurrentSong(song); setIsPlaying(true); }
  };

  const nextSong = () => {
    if (!currentSong || filtered.length === 0) return;
    const idx = filtered.findIndex((s) => s.id === currentSong.id);
    setCurrentSong(filtered[(idx + 1) % filtered.length]);
    setIsPlaying(true);
  };

  const prevSong = () => {
    if (!currentSong || filtered.length === 0) return;
    const idx = filtered.findIndex((s) => s.id === currentSong.id);
    setCurrentSong(filtered[(idx - 1 + filtered.length) % filtered.length]);
    setIsPlaying(true);
  };

  const handleDelete = async (id: string) => {
    await deleteSongDB(id);
    if (currentSong?.id === id) { setCurrentSong(null); setIsPlaying(false); }
    fetchSongs();
  };

  const handleDownload = (song: Song) => {
    const link = document.createElement("a");
    link.href = song.audio;
    link.download = `${song.artist} - ${song.title}.mp3`;
    link.click();
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] pb-24">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 bg-[#0a0a0a]/80 backdrop-blur-2xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4">
          <h1 className="text-xl font-black tracking-tight flex-shrink-0">
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">WAVY</span>
          </h1>
          <div className="flex-1 relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar canciones o artistas..."
              className="w-full bg-white/5 border border-white/5 rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-white/10 transition-colors"
            />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowUpload(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-pink-600 to-purple-600 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity">
              <Upload className="h-4 w-4" /> <span className="hidden sm:inline">Subir</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
              <Disc3 className="h-12 w-12 text-pink-500/30" />
            </motion.div>
            <p className="text-white/20 text-sm mt-4">Cargando biblioteca...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
              <Music className="h-10 w-10 text-white/10" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              {songs.length === 0 ? "Tu biblioteca está vacía" : "Sin resultados"}
            </h2>
            <p className="text-white/30 text-sm mb-8 max-w-sm">
              {songs.length === 0
                ? "Comienza subiendo tus canciones favoritas. Sin anuncios, sin complicaciones."
                : `No se encontró "${search}". Intenta con otra búsqueda.`}
            </p>
            {songs.length === 0 && (
              <button onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-600 to-purple-600 rounded-full font-semibold hover:opacity-90 transition-opacity">
                <Plus className="h-5 w-5" /> Subir mi primera canción
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-6 mb-6 text-xs text-white/20">
              <span className="flex items-center gap-1.5"><ListMusic className="h-3.5 w-3.5" /> {songs.length} canciones</span>
              {search && <span className="text-pink-400/60">{filtered.length} resultado{filtered.length !== 1 ? "s" : ""}</span>}
            </div>
            {/* Mobile download banner */}
            <div className="sm:hidden mb-4 p-3 rounded-xl bg-gradient-to-r from-pink-500/10 to-purple-500/10 border border-pink-500/20 text-center">
              <p className="text-xs text-pink-300/60">🎧 Reproduce antes de descargar. Cero anuncios, cero basura.</p>
            </div>
            <div className="space-y-1">
              {filtered.map((song, i) => (
                <motion.div key={song.id}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                  onClick={() => playSong(song)}
                  className={`group flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${
                    currentSong?.id === song.id ? "bg-white/10" : "hover:bg-white/5"
                  }`}
                >
                  <div className="w-8 text-center flex-shrink-0">
                    <span className={`text-sm tabular-nums ${currentSong?.id === song.id && isPlaying ? "text-pink-500" : "text-white/20"}`}>
                      {currentSong?.id === song.id && isPlaying ? (
                        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
                          <Music className="h-4 w-4 text-pink-500 inline" />
                        </motion.div>
                      ) : `${i + 1}`}
                    </span>
                  </div>
                  <div className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
                    <img src={song.cover} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${currentSong?.id === song.id ? "text-pink-500" : "text-white"}`}>{song.title}</p>
                    <p className="text-xs text-white/30 truncate">{song.artist}{song.album ? ` · ${song.album}` : ""}</p>
                  </div>
                  <span className="text-xs text-white/15 tabular-nums hidden sm:block">{formatTime(song.duration)}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={(e) => { e.stopPropagation(); handleDownload(song); }}
                      className="sm:hidden p-2 hover:bg-pink-500/10 rounded-lg transition-colors">
                      <Download className="h-4 w-4 text-pink-500/60" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDownload(song); }}
                      className="hidden sm:block p-2 hover:bg-white/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                      <Download className="h-4 w-4 text-white/40 hover:text-pink-500" />
                    </button>
                    {isAdmin && (
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(song.id); }}
                        className="p-2 hover:bg-red-500/10 rounded-lg transition-colors">
                        <Trash2 className="h-4 w-4 text-white/20 hover:text-red-500" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
        {/* Admin toggle */}
        {!isAdmin && (
          <button onClick={() => setShowAdmin(true)}
            className="fixed bottom-24 left-4 z-40 p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors" title="Admin">
            <Settings className="h-4 w-4 text-white/10" />
          </button>
        )}
      </div>

      {/* ── Admin Auth ── */}
      <AnimatePresence>
        {showAdmin && !isAdmin && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80" onClick={() => setShowAdmin(false)} />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="relative bg-[#161616] rounded-2xl border border-white/10 p-6 w-full max-w-sm">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Lock className="h-5 w-5 text-white/30" /> Admin</h3>
              <input type="password" value={adminPass} onChange={(e) => setAdminPass(e.target.value)}
                placeholder="Contraseña"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 mb-4"
                onKeyDown={(e) => { if (e.key === "Enter" && adminPass === "wavy2024") { setIsAdmin(true); setShowAdmin(false); setAdminPass(""); } }}
              />
              <button onClick={() => { if (adminPass === "wavy2024") { setIsAdmin(true); setShowAdmin(false); setAdminPass(""); } }}
                className="w-full py-3 bg-white/10 rounded-xl font-semibold hover:bg-white/15 transition-colors">
                Entrar
              </button>
              <p className="text-white/10 text-xs text-center mt-3">wavy2024</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Player ── */}
      <AudioPlayer song={currentSong} isPlaying={isPlaying}
        onPlayPause={() => setIsPlaying(!isPlaying)} onNext={nextSong} onPrev={prevSong} />

      {/* ── Upload Modal ── */}
      <UploadModal open={showUpload} onClose={() => setShowUpload(false)} onUploaded={fetchSongs} />
    </main>
  );
}
