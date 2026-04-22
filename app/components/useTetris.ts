'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { COLS, ROWS, SHAPES, COLORS, PieceType, POINTS, INITIAL_SPEED, SPEED_INCREMENT, LINES_PER_LEVEL } from './tetris_constants';

export interface Piece {
  pos: { x: number; y: number };
  shape: number[][];
  type: PieceType;
  color: string;
}

export function useTetris() {
  const [grid, setGrid] = useState<string[][]>(
    Array.from({ length: ROWS }, () => Array(COLS).fill(''))
  );
  const [activePiece, setActivePiece] = useState<Piece | null>(null);
  const [nextPiece, setNextPiece] = useState<Piece | null>(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [time, setTime] = useState(0); // in milliseconds

  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const dropCounterRef = useRef<number>(0);

  const getRandomPiece = useCallback((): Piece => {
    const types: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    const type = types[Math.floor(Math.random() * types.length)];
    const shape = SHAPES[type];
    return {
      pos: { x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 },
      type,
      shape: JSON.parse(JSON.stringify(shape)),
      color: COLORS[type],
    };
  }, []);

  const spawnPiece = useCallback(() => {
    const piece = nextPiece || getRandomPiece();
    const newNext = getRandomPiece();

    if (checkCollision(piece.pos.x, piece.pos.y, piece.shape)) {
      setGameOver(true);
      return;
    }

    setActivePiece(piece);
    setNextPiece(newNext);
  }, [nextPiece, getRandomPiece]);

  const checkCollision = (x: number, y: number, shape: number[][], currentGrid = grid) => {
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col] !== 0) {
          const newX = x + col;
          const newY = y + row;
          if (
            newX < 0 ||
            newX >= COLS ||
            newY >= ROWS ||
            (newY >= 0 && currentGrid[newY][newX] !== '')
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const mergePiece = useCallback((pieceToMerge: Piece | null = activePiece) => {
    if (!pieceToMerge) return;

    const newGrid = grid.map(row => [...row]);
    pieceToMerge.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const gridY = pieceToMerge.pos.y + y;
          const gridX = pieceToMerge.pos.x + x;
          if (gridY >= 0 && gridY < ROWS && gridX >= 0 && gridX < COLS) {
            newGrid[gridY][gridX] = pieceToMerge.color;
          }
        }
      });
    });

    // Clear lines
    let clearedCount = 0;
    const filteredGrid = newGrid.filter(row => {
      const isFull = row.every(cell => cell !== '');
      if (isFull) clearedCount++;
      return !isFull;
    });

    while (filteredGrid.length < ROWS) {
      filteredGrid.unshift(Array(COLS).fill(''));
    }

    if (clearedCount > 0) {
      const pointValues = [0, POINTS.SINGLE, POINTS.DOUBLE, POINTS.TRIPLE, POINTS.TETRIS];
      setScore(prev => prev + pointValues[clearedCount] * level);
      setLines(prev => {
        const newLines = prev + clearedCount;
        if (newLines >= 3) {
          setGameOver(true);
        }
        if (Math.floor(newLines / LINES_PER_LEVEL) > Math.floor(prev / LINES_PER_LEVEL)) {
          setLevel(l => l + 1);
        }
        return newLines;
      });
    }

    setGrid(filteredGrid);
    setActivePiece(null);
    spawnPiece();
  }, [activePiece, grid, level, spawnPiece]);

  const move = useCallback((dx: number, dy: number) => {
    if (!activePiece || gameOver || paused) return false;

    if (!checkCollision(activePiece.pos.x + dx, activePiece.pos.y + dy, activePiece.shape)) {
      setActivePiece(prev => ({
        ...prev!,
        pos: { x: prev!.pos.x + dx, y: prev!.pos.y + dy },
      }));
      return true;
    } else if (dy > 0) {
      mergePiece();
    }
    return false;
  }, [activePiece, gameOver, paused, checkCollision, mergePiece]);

  const rotate = useCallback(() => {
    if (!activePiece || gameOver || paused) return;

    const rotated = activePiece.shape[0].map((_, index) =>
      activePiece.shape.map(col => col[index]).reverse()
    );

    if (!checkCollision(activePiece.pos.x, activePiece.pos.y, rotated)) {
      setActivePiece(prev => ({ ...prev!, shape: rotated }));
    }
  }, [activePiece, gameOver, paused, checkCollision]);

  const hardDrop = useCallback(() => {
    if (!activePiece || gameOver || paused) return;
    
    let dy = 0;
    while (!checkCollision(activePiece.pos.x, activePiece.pos.y + dy + 1, activePiece.shape)) {
      dy++;
    }
    
    const droppedPiece = {
      ...activePiece,
      pos: { ...activePiece.pos, y: activePiece.pos.y + dy }
    };
    
    mergePiece(droppedPiece);
  }, [activePiece, gameOver, paused, checkCollision, mergePiece]);

  const dropFactor = Math.pow(SPEED_INCREMENT, level - 1);
  const dropInterval = INITIAL_SPEED * dropFactor;

  const update = useCallback((time: number) => {
    if (!isActive || paused || gameOver) return;

    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;
    dropCounterRef.current += deltaTime;
    
    setTime(prev => prev + deltaTime);

    if (dropCounterRef.current > dropInterval) {
      move(0, 1);
      dropCounterRef.current = 0;
    }

    requestRef.current = requestAnimationFrame(update);
  }, [isActive, paused, gameOver, dropInterval, move]);

  useEffect(() => {
    if (isActive && !activePiece && !gameOver) {
      spawnPiece();
    }
  }, [isActive, activePiece, gameOver, spawnPiece]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);

  const reset = () => {
    setGrid(Array.from({ length: ROWS }, () => Array(COLS).fill('')));
    setScore(0);
    setLevel(1);
    setLines(0);
    setGameOver(false);
    setPaused(false);
    setActivePiece(null);
    setNextPiece(null);
    setTime(0);
  };

  return {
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
  };
}
