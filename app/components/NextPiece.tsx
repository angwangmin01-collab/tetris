'use client';

import React, { useRef, useEffect } from 'react';
import { BLOCK_SIZE } from './tetris_constants';
import { Piece } from './useTetris';

interface Props {
  piece: Piece | null;
}

const NextPiece: React.FC<Props> = ({ piece }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !piece) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const size = BLOCK_SIZE * 0.8;
    const shape = piece.shape;
    const color = piece.color;

    // Center the piece
    const offsetX = (canvas.width - shape[0].length * size) / 2;
    const offsetY = (canvas.height - shape.length * size) / 2;

    shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          ctx.fillStyle = color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = color;
          
          // Draw mini block
          const r = 3;
          const px = offsetX + x * size;
          const py = offsetY + y * size;
          
          ctx.beginPath();
          ctx.roundRect(px + 1, py + 1, size - 2, size - 2, r);
          ctx.fill();
        }
      });
    });
  }, [piece]);

  return (
    <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 shadow-lg">
      <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Next</span>
      <div className="w-24 h-24 flex items-center justify-center bg-black/20 rounded-lg">
        <canvas ref={canvasRef} width={96} height={96} />
      </div>
    </div>
  );
};

export default NextPiece;
