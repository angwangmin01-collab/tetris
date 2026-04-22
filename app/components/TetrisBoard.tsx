'use client';

import React, { useRef, useEffect } from 'react';
import { COLS, ROWS, BLOCK_SIZE } from './tetris_constants';
import { Piece } from './useTetris';

interface Props {
  grid: string[][];
  activePiece: Piece | null;
}

const TetrisBoard: React.FC<Props> = ({ grid, activePiece }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid Lines (Subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * BLOCK_SIZE, 0);
      ctx.lineTo(x * BLOCK_SIZE, ROWS * BLOCK_SIZE);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * BLOCK_SIZE);
      ctx.lineTo(COLS * BLOCK_SIZE, y * BLOCK_SIZE);
      ctx.stroke();
    }

    // Draw Static Grid
    grid.forEach((row, y) => {
      row.forEach((color, x) => {
        if (color) {
          drawBlock(ctx, x, y, color);
        }
      });
    });

    // Draw Ghost Piece (Optional but premium feel)
    if (activePiece) {
      // Find ghost position
      let ghostY = activePiece.pos.y;
      while (!checkCollision(activePiece.pos.x, ghostY + 1, activePiece.shape, grid)) {
        ghostY++;
      }
      
      // Draw ghost
      activePiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            drawBlock(ctx, activePiece.pos.x + x, ghostY + y, activePiece.color, true);
          }
        });
      });

      // Draw Active Piece
      activePiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            drawBlock(ctx, activePiece.pos.x + x, activePiece.pos.y + y, activePiece.color);
          }
        });
      });
    }
  }, [grid, activePiece]);

  const drawBlock = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, isGhost: boolean = false) => {
    ctx.save();
    ctx.translate(x * BLOCK_SIZE, y * BLOCK_SIZE);
    
    if (isGhost) {
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
    } else {
      // Background with gradient
      const gradient = ctx.createLinearGradient(0, 0, BLOCK_SIZE, BLOCK_SIZE);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, adjustColor(color, -40));
      
      ctx.fillStyle = gradient;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      
      // Rounded rect effect
      const r = 4;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(BLOCK_SIZE - r, 0);
      ctx.quadraticCurveTo(BLOCK_SIZE, 0, BLOCK_SIZE, r);
      ctx.lineTo(BLOCK_SIZE, BLOCK_SIZE - r);
      ctx.quadraticCurveTo(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE - r, BLOCK_SIZE);
      ctx.lineTo(r, BLOCK_SIZE);
      ctx.quadraticCurveTo(0, BLOCK_SIZE, 0, BLOCK_SIZE - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      ctx.fill();

      // Top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(4, 4, BLOCK_SIZE - 8, 4);
    }
    
    ctx.restore();
  };

  const adjustColor = (color: string, amount: number) => {
    const clamp = (val: number) => Math.min(Math.max(val, 0), 255);
    const hex = color.replace('#', '');
    const num = parseInt(hex, 16);
    const r = clamp((num >> 16) + amount);
    const g = clamp(((num >> 8) & 0x00FF) + amount);
    const b = clamp((num & 0x0000FF) + amount);
    return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
  };

  const checkCollision = (x: number, y: number, shape: number[][], currentGrid: string[][]) => {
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

  return (
    <div className="relative p-1 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl overflow-hidden">
      <canvas
        ref={canvasRef}
        width={COLS * BLOCK_SIZE}
        height={ROWS * BLOCK_SIZE}
        className="block"
      />
    </div>
  );
};

export default TetrisBoard;
