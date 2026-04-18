import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Ghost } from 'lucide-react';

const TRACKS = [
  {
    id: 1,
    title: "Neon Dreams (AI Generated)",
    artist: "Synth Mind",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "Cyberpunk Grid (AI Generated)",
    artist: "Neural Nexus",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "Synthwave Error (AI Generated)",
    artist: "Glitch 404",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration;
      if (duration > 0) {
        setProgress((current / duration) * 100);
      }
    }
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
    setProgress(0);
  };

  const handlePrev = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
    setProgress(0);
  };

  // --- Snake Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);

  const directionRef = useRef(direction);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameRunning(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }

      if (!isGameRunning || gameOver) return;

      const currentDir = directionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
          if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameRunning, gameOver]);

  useEffect(() => {
    if (!isGameRunning || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const currentDir = directionRef.current;
        const newHead = {
          x: head.x + currentDir.x,
          y: head.y + currentDir.y,
        };

        // Check walls
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          handleGameOver();
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          handleGameOver();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 10);
    const gameInterval = setInterval(moveSnake, speed);

    return () => clearInterval(gameInterval);
  }, [isGameRunning, gameOver, food, generateFood, score]);

  const handleGameOver = () => {
    setGameOver(true);
    setIsGameRunning(false);
    if (score > highScore) {
      setHighScore(score);
    }
  };

  return (
    <div className="h-screen w-full bg-[#050505] text-[#00ffff] font-vt323 overflow-hidden grid lg:grid-cols-[300px_1fr_300px] lg:grid-rows-[120px_1fr_140px] grid-cols-1 grid-rows-[auto_1fr_auto] gap-[2px] relative selection:bg-[#ff00ff]/30 scanlines static-noise">
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={handleNext}
        onTimeUpdate={handleTimeUpdate}
      />
      
      {/* Decorative background grid with tearing feel */}
      <div className="absolute inset-0 pointer-events-none z-0 mix-blend-screen opacity-40" style={{
        backgroundImage: 'linear-gradient(rgba(0,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.15) 1px, transparent 1px)',
        backgroundSize: '32px 32px'
      }} />

      {/* Header */}
      <header className="lg:col-span-3 flex items-center justify-between px-4 lg:px-10 border-b-[3px] border-[#00ffff] bg-[#050505]/90 backdrop-blur-sm relative z-10 shrink-0 h-[120px]">
         <h1 className="text-5xl lg:text-[80px] font-vt323 uppercase tracking-tighter leading-none text-white glitch drop-shadow-lg" data-text="SYNTH SNAKE">
            SYNTH SNAKE
         </h1>
         <div className="font-vt323 text-xl text-[#050505] bg-[#ff00ff] px-2 py-1 rounded-sm glitch" data-text="V.2.04-NEON">V.2.04-NEON</div>
      </header>

      {/* Sidebar Left */}
      <aside className="hidden lg:flex p-8 border-r-2 border-[#ff00ff]/40 flex-col gap-6 relative z-10 bg-black/60 row-start-2 col-start-1">
         <div>
           <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>PLAYLIST_DATA</p>
           {TRACKS.map((track, idx) => (
             <div key={track.id} onClick={() => { setCurrentTrackIndex(idx); setIsPlaying(true); setProgress(0); }} className={`py-3 flex justify-between text-xl cursor-pointer hover:bg-[#00ffff]/10 transition-colors ${idx === currentTrackIndex ? 'text-white bg-[#ff00ff]/20 border-l-4 border-[#00ffff] pl-2' : 'text-[#00ffff]'}`}>
               <span className="truncate mr-2">&gt; 0{idx+1}. {track.title.replace(' (AI Generated)', '')}</span>
             </div>
           ))}
         </div>
         <div className="mt-auto">
           <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>SYS_STATUS:</p>
           <p className="text-2xl text-white outline-none animate-pulse">● COMPROMISED</p>
         </div>
      </aside>

      {/* Game Area */}
      <main className="flex items-center justify-center row-start-2 lg:col-start-2 relative z-10" style={{ background: 'radial-gradient(circle at center, #1a001a, #050505)' }}>
        <div className="w-[90vw] max-w-[400px] aspect-square bg-[#050505] border-[6px] border-[#00ffff] relative shrink-0" style={{ boxShadow: '0 0 25px rgba(0,255,255,0.4), inset 0 0 20px rgba(255,0,255,0.2)', padding: '2px' }}>
          {/* Game Elements */}
          {snake.map((segment, index) => {
            const isHead = index === 0;
            return (
              <div
                key={`${index}-${segment.x}-${segment.y}`}
                className="absolute"
                style={{
                  width: `calc(${100 / GRID_SIZE}% - 0.5px)`,
                  height: `calc(${100 / GRID_SIZE}% - 0.5px)`,
                  left: `${(segment.x / GRID_SIZE) * 100}%`,
                  top: `${(segment.y / GRID_SIZE) * 100}%`,
                  backgroundColor: isHead ? '#ffffff' : '#00ffff',
                  boxShadow: isHead ? '0 0 10px #ffffff, 0 0 15px #00ffff' : 'none',
                  zIndex: isHead ? 10 : 5,
                }}
              />
            );
          })}
          
          <div
            className="absolute rounded-none animate-pulse"
            style={{
              width: `calc(${100 / GRID_SIZE}% - 1px)`,
              height: `calc(${100 / GRID_SIZE}% - 1px)`,
              left: `${(food.x / GRID_SIZE) * 100}%`,
              top: `${(food.y / GRID_SIZE) * 100}%`,
              backgroundColor: '#ff00ff',
              boxShadow: '0 0 15px #ff00ff, 0 0 5px #ffffff inset'
            }}
          />

          {/* Overlays */}
          {(!isGameRunning && !gameOver) && (
            <div className="absolute inset-0 bg-[#050505]/70 backdrop-blur-none flex flex-col items-center justify-center z-20">
              <button 
                onClick={resetGame}
                className="px-8 py-3 bg-[#050505] border-2 border-[#ff00ff] text-[#ff00ff] text-2xl font-vt323 uppercase hover:bg-[#ff00ff] hover:text-[#050505] transition-none button-glitch"
                style={{ boxShadow: '4px 4px 0 #00ffff' }}
              >
                &gt; INIT_SEQUENCE
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 bg-red-900/40 backdrop-blur-sm flex flex-col items-center justify-center z-20">
               <div className="text-6xl font-vt323 text-white tracking-widest mb-4 text-center leading-none uppercase glitch" data-text="FATAL_ERR" style={{ textShadow: '4px 4px 0 #ff00ff' }}>
                 FATAL_ERR
               </div>
              <div className="text-[#00ffff] bg-black mb-8 font-vt323 text-2xl tracking-widest uppercase border border-[#00ffff] px-4 py-2">MEMORY: {score}</div>
              <button 
                onClick={resetGame}
                className="px-8 py-3 bg-black border-2 border-[#00ffff] text-[#00ffff] text-2xl font-vt323 uppercase hover:bg-[#00ffff] hover:text-black transition-none"
                style={{ boxShadow: '4px 4px 0 #ff00ff' }}
              >
                &gt; RECTIFY
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Sidebar Right */}
      <aside className="hidden lg:flex p-8 border-l-2 border-[#ff00ff]/40 flex-col gap-10 relative z-10 bg-black/60 row-start-2 col-start-3">
         <div>
           <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>MEM_DUMP</p>
           <div className="text-6xl font-vt323 leading-none text-white">{String(score).padStart(5, '0')}</div>
         </div>
         <div>
           <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>MAX_MEM</p>
           <div className="text-6xl font-vt323 leading-none text-[#00ffff]">{String(highScore).padStart(5, '0')}</div>
         </div>
         <div>
            <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>TIER_LVL</p>
            <p className="text-4xl text-white font-vt323">&gt; {Math.max(1, Math.floor(score/50) + 1).toString().padStart(2, '0')}/15</p>
         </div>
      </aside>

      {/* Footer */}
      <footer className="lg:col-span-3 bg-[#050505] border-t-[3px] border-[#00ffff] grid lg:grid-cols-[300px_1fr_300px] gap-4 grid-cols-1 items-center px-4 lg:px-10 relative z-10 py-4 lg:py-0 h-auto lg:h-[140px]">
         <div className="flex items-center gap-[15px] justify-center lg:justify-start">
            <div className="w-[60px] h-[60px] shrink-0 border-2 border-[#ff00ff] flex items-center justify-center bg-black">
               <div className="w-full h-full opacity-60" style={{ background: 'repeating-linear-gradient(45deg, #00ffff 0px, #00ffff 4px, #ff00ff 4px, #ff00ff 8px)' }} />
            </div>
            <div className="overflow-hidden min-w-0">
               <h3 className="text-2xl font-vt323 tracking-widest truncate leading-none uppercase text-white glitch" data-text={TRACKS[currentTrackIndex].title.replace(' (AI Generated)', '')}>{TRACKS[currentTrackIndex].title.replace(' (AI Generated)', '')}</h3>
               <p className="text-lg opacity-80 truncate uppercase text-[#00ffff] mt-1">:: {TRACKS[currentTrackIndex].artist}</p>
            </div>
         </div>

         <div className="flex justify-center items-center gap-[40px]">
            <button onClick={handlePrev} className="w-[50px] h-[50px] bg-black border-2 border-[#00ffff] text-[#00ffff] flex items-center justify-center hover:bg-[#00ffff] hover:text-black transition-none scale-100 active:scale-95" style={{boxShadow: '3px 3px 0 #ff00ff'}}>
              <span className="text-xl -ml-1 flex tracking-tighter">{"<<"}</span>
            </button>
            <button onClick={handlePlayPause} className="w-[70px] h-[70px] bg-[#ff00ff] text-black border-2 border-[#00ffff] flex items-center justify-center hover:bg-white hover:border-[#ff00ff] transition-none scale-100 active:scale-95" style={{boxShadow: '4px 4px 0 #00ffff'}}>
              <span className="text-3xl font-bold">{isPlaying ? "||" : ">"}</span>
            </button>
            <button onClick={handleNext} className="w-[50px] h-[50px] bg-black border-2 border-[#00ffff] text-[#00ffff] flex items-center justify-center hover:bg-[#00ffff] hover:text-black transition-none scale-100 active:scale-95" style={{boxShadow: '3px 3px 0 #ff00ff'}}>
              <span className="text-xl -mr-1 flex tracking-tighter">{">>"}</span>
            </button>
         </div>

         <div className="hidden lg:flex flex-col items-end justify-center w-full">
            <p className="text-sm uppercase tracking-widest text-[#ff00ff] mb-2" style={{textShadow: '1px 1px 0 #00ffff'}}>SIGNAL_NOISE</p>
            <div className="flex gap-1 justify-end h-[30px] items-end w-full mb-1">
               <div className="w-2 bg-[#00ffff] transition-all duration-[50ms]" style={{ height: isPlaying ? `${Math.random()*100}%` : '20%' }}></div>
               <div className="w-2 bg-white transition-all duration-[50ms]" style={{ height: isPlaying ? `${Math.random()*100}%`: '20%' }}></div>
               <div className="w-2 bg-[#ff00ff] transition-all duration-[50ms]" style={{ height: isPlaying ? `${Math.random()*100}%` : '20%' }}></div>
               <div className="w-2 bg-white transition-all duration-[50ms]" style={{ height: isPlaying ? `${Math.random()*100}%` : '20%' }}></div>
               <div className="w-2 bg-[#00ffff] transition-all duration-[50ms]" style={{ height: isPlaying ? `${Math.random()*100}%` : '20%' }}></div>
            </div>
            {/* Minimalist Progress Line */}
            <div className="w-full h-[4px] bg-[#ff00ff]/30 mt-2 max-w-[200px] border border-[#ff00ff]/50 relative">
               <div className="h-full bg-[#00ffff] pointer-events-none" style={{ width: `${progress}%` }}></div>
            </div>
         </div>

         {/* Mobile Progress Line */}
         <div className="lg:hidden w-full h-[4px] bg-[#ff00ff]/30 mt-4 border border-[#ff00ff]/50">
            <div className="h-full bg-[#00ffff] pointer-events-none" style={{ width: `${progress}%` }}></div>
         </div>
      </footer>
    </div>
  );
}
