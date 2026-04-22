'use client';

import { useState, useEffect, useRef } from 'react';
import { useTetris } from './components/useTetris';
import TetrisBoard from './components/TetrisBoard';
import NextPiece from './components/NextPiece';

export default function Home() {
  const [userName, setUserName] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [topScores, setTopScores] = useState<{ name: string; time: number }[]>([]);

  const {
    grid,
    activePiece,
    nextPiece,
    score,
    level,
    lines,
    gameOver,
    setGameOver,
    paused,
    setPaused,
    isActive,
    setIsActive,
    time,
    move,
    rotate,
    hardDrop,
    reset,
  } = useTetris();

  const hasSavedRef = useRef(false);

  useEffect(() => {
    if (gameOver && lines >= 3 && !hasSavedRef.current) {
      console.log('✅ MISSION COMPLETE! 데이터 저장을 시작합니다...');
      hasSavedRef.current = true;
      
      const newScore = { name: userName || 'Unknown', time: time };
      
      // 로컬 스토리지 저장
      const savedScores = JSON.parse(localStorage.getItem('tetris_mission_scores') || '[]');
      const updatedScores = [...savedScores, newScore]
        .sort((a, b) => a.time - b.time)
        .slice(0, 10);
      localStorage.setItem('tetris_mission_scores', JSON.stringify(updatedScores));
      setTopScores(updatedScores.slice(0, 3));
      
      // 구글 시트 저장
      saveToGoogleSheets(newScore);
    } else if (gameOver && lines < 3) {
      const savedScores = JSON.parse(localStorage.getItem('tetris_mission_scores') || '[]');
      setTopScores(savedScores.slice(0, 3));
    }
    
    // 리셋 시 저장 플래그 초기화
    if (!gameOver) {
      hasSavedRef.current = false;
    }
  }, [gameOver, lines, userName, time]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isStarted || gameOver || paused) return;

      switch (e.key) {
        case 'ArrowLeft':
          move(-1, 0);
          break;
        case 'ArrowRight':
          move(1, 0);
          break;
        case 'ArrowDown':
          move(0, 1);
          break;
        case 'ArrowUp':
          rotate();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
          setPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStarted, move, rotate, hardDrop, gameOver, paused, setPaused]);

  const saveToGoogleSheets = async (data: { name: string; time: number }) => {
    // 1단계에서 복사한 웹 앱 URL을 아래 따옴표 안에 붙여넣으세요!
    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby952RmQRG6Q5ELb-a9Jo1_cV7HZN5dSlDpaOPIJWKsbXdhbDubo3IGu7YnUkElDmYu/exec';
    
    if (APPS_SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE') {
      console.warn('Google Sheets URL이 설정되지 않았습니다.');
      return;
    }

    try {
      // 구글 시트가 가장 잘 읽을 수 있는 폼 데이터(URLSearchParams) 형식으로 변환합니다.
      const params = new URLSearchParams();
      params.append('name', data.name);
      params.append('time', (data.time / 1000).toFixed(2));

      await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors', // Apps Script와의 통신 핵심
        body: params,    // JSON 대신 파라미터 형태로 전달
      });
      console.log('구글 시트 전송 시도 완료');
    } catch (error) {
      console.error('전송 중 에러 발생:', error);
    }
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim()) {
      setIsStarted(true);
      setIsActive(true);
    }
  };

  const handleReset = () => {
    reset();
    setIsStarted(false);
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white selection:bg-purple-500/30 overflow-hidden font-sans">
      {/* Dynamic Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full animate-pulse" />
      </div>

      {!isStarted ? (
        <div className="relative z-20 flex flex-col items-center gap-12 max-w-md w-full px-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="text-center">
            <h1 className="text-8xl font-black italic tracking-tighter bg-clip-text text-transparent bg-gradient-to-br from-white via-white to-white/20 mb-2">
              TETRIS
            </h1>
            <p className="text-sm font-medium text-zinc-500 tracking-[0.5em] uppercase">Neon Edition</p>
          </div>

          <form onSubmit={handleStart} className="w-full space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 ml-4">
                Pilot Name
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="ENTER YOUR NAME"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/20 transition-all"
                required
                maxLength={15}
              />
            </div>
            
            <button
              type="submit"
              className="w-full py-5 bg-white text-black font-black text-xl rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-white/10 group overflow-hidden relative"
            >
              <span className="relative z-10 uppercase tracking-widest">Connect to Grid</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            </button>
          </form>

          <div className="flex flex-col items-center gap-4">
            <p className="text-[10px] text-zinc-600 text-center uppercase tracking-widest">
              Clear 3 lines to complete the mission.
            </p>
            <div className="h-px w-8 bg-white/10" />
            <p className="text-[11px] text-zinc-500 font-medium tracking-wider text-center">
              AI코딩을활용한창의적앱개발<br/>
              신소재공학과 안광민
            </p>
          </div>
        </div>
      ) : (
        <main className="relative z-10 flex flex-col md:flex-row gap-8 items-start p-8 max-w-5xl w-full animate-in fade-in duration-700">
          {/* Left Panel: Game Board */}
          <div className="flex-1 flex justify-center">
            <div className="relative group">
              {/* Board Glow */}
              <div className="absolute -inset-0.5 bg-gradient-to-t from-purple-500 to-blue-500 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-1000" />
              
              <TetrisBoard grid={grid} activePiece={activePiece} />

              {/* Overlays */}
              {(gameOver || paused) && (
                <div className="absolute inset-0 flex items-center justify-center z-20 backdrop-blur-sm rounded-xl overflow-hidden">
                  <div className="bg-black/60 w-full h-full absolute inset-0" />
                  <div className="relative p-6 md:p-8 bg-zinc-900 border border-white/20 rounded-2xl shadow-2xl flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-300 max-w-xs w-full mx-4">
                    <h2 className="text-3xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-white/40 text-center">
                      {gameOver ? (lines >= 3 ? 'MISSION COMPLETE' : 'MISSION FAILED') : 'PAUSED'}
                    </h2>
                    
                    <div className="flex flex-col items-center gap-1 w-full border-b border-white/10 pb-4">
                       <p className="text-white font-bold opacity-80 uppercase tracking-widest">{userName}</p>
                      <p className="text-xs text-zinc-400">Final Time: {formatTime(time)}</p>
                    </div>

                    {/* Leaderboard Section */}
                    <div className="w-full space-y-3">
                       <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 text-center">Top 3 Records</h3>
                       <div className="space-y-2">
                         {topScores.length > 0 ? topScores.map((score, i) => (
                           <div key={i} className="flex justify-between items-center bg-white/5 px-4 py-2 rounded-lg text-sm">
                             <span className="flex items-center gap-2">
                               <span className="text-zinc-500 font-mono text-xs">{i+1}</span>
                               <span className="font-medium truncate max-w-[80px]">{score.name}</span>
                             </span>
                             <span className="font-mono text-blue-400">{formatTime(score.time)}</span>
                           </div>
                         )) : (
                           <p className="text-[10px] text-zinc-600 text-center py-2 italic font-mono">No records yet</p>
                         )}
                       </div>
                    </div>

                    <button
                      onClick={gameOver ? handleReset : () => setPaused(false)}
                      className="w-full py-3 bg-white text-black font-bold rounded-xl hover:scale-[1.02] transition-transform active:scale-95"
                    >
                      {gameOver ? 'New Mission' : 'Resume'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Info & Controls */}
          <div className="flex flex-col gap-6 w-full md:w-64">
            {/* Logo/Title */}
            <div className="mb-4">
              <h1 className="text-4xl font-black italic tracking-tighter bg-clip-text text-transparent bg-gradient-to-br from-white via-white to-white/20">
                TETRIS
              </h1>
              <p className="text-xs font-medium text-zinc-500 tracking-[0.3em] ml-1 uppercase">{userName}</p>
            </div>

            <NextPiece piece={nextPiece} />

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4">
              <StatCard label="Time" value={formatTime(time)} />
              <StatCard label="Score" value={score.toLocaleString()} />
              <StatCard label="Goal Lines" value={`${lines} / 3`} />
            </div>

            {/* Pause / Resume Button */}
            {!gameOver && (
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setPaused(!paused)}
                  className="w-full py-4 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 active:scale-95 transition-all font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-2"
                >
                  {paused ? (
                    <>
                      <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1" />
                      Resume
                    </>
                  ) : (
                    <>
                      <div className="flex gap-1">
                        <div className="w-1.5 h-3 bg-white" />
                        <div className="w-1.5 h-3 bg-white" />
                      </div>
                      Pause
                    </>
                  )}
                </button>
                <button
                  onClick={() => setGameOver(true)}
                  className="w-full py-3 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 hover:text-red-300 active:scale-95 transition-all font-bold uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
                >
                  Exit Mission
                </button>
              </div>
            )}

            {/* Controls Mini-Guide */}
            <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10 text-[10px] text-zinc-500 space-y-2">
              <p className="font-bold uppercase tracking-widest text-zinc-400 mb-2">Controls</p>
              <div className="flex justify-between"><span>ARROWS</span> <span>MOVE / ROTATE</span></div>
              <div className="flex justify-between"><span>SPACE</span> <span>HARD DROP</span></div>
              <div className="flex justify-between"><span>P</span> <span>PAUSE</span></div>
            </div>
          </div>
        </main>
      )}

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.1; }
          50% { opacity: 0.15; }
        }
      `}</style>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="p-4 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 shadow-lg flex flex-col">
      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">{label}</span>
      <span className="text-2xl font-mono font-medium">{value}</span>
    </div>
  );
}
