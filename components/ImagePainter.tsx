
import React, { useRef, useState, useEffect } from 'react';

interface Point { x: number; y: number; }
interface Rect { x: number; y: number; width: number; height: number; }
interface Selection { id: string; rect: Rect; color: string; }

interface ImagePainterProps {
  imageSrc: string;
  onBatchFinished: (results: { crop: HTMLCanvasElement; selection: Selection }[]) => void;
  onCancel: () => void;
  isProcessing?: boolean;
}

const COLORS = ['#6366f1', '#e11d48', '#d97706', '#059669', '#7c3aed', '#db2777'];

const ImagePainter: React.FC<ImagePainterProps> = ({ 
  imageSrc, 
  onBatchFinished,
  onCancel, 
  isProcessing = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [selections, setSelections] = useState<Selection[]>([]);
  const [startPos, setStartPos] = useState<Point | null>(null);
  const [currentPos, setCurrentPos] = useState<Point | null>(null);
  
  // Panning state
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  
  // Multi-touch state
  const [initialDistance, setInitialDistance] = useState<number | null>(null);
  const [initialZoom, setInitialZoom] = useState<number>(1);
  const [initialMidpoint, setInitialMidpoint] = useState<Point | null>(null);
  const [initialOffset, setInitialOffset] = useState<Point>({ x: 0, y: 0 });

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.globalCompositeOperation = 'destination-out';
    selections.forEach(s => ctx.fillRect(s.rect.x, s.rect.y, s.rect.width, s.rect.height));
    ctx.globalCompositeOperation = 'source-over';

    selections.forEach(s => {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1 / zoom;
      ctx.strokeRect(s.rect.x, s.rect.y, s.rect.width, s.rect.height);
      ctx.fillStyle = `${s.color}11`;
      ctx.fillRect(s.rect.x, s.rect.y, s.rect.width, s.rect.height);
    });

    if (startPos && currentPos) {
      const x = Math.min(startPos.x, currentPos.x);
      const y = Math.min(startPos.y, currentPos.y);
      const width = Math.abs(startPos.x - currentPos.x);
      const height = Math.abs(startPos.y - currentPos.y);
      const color = COLORS[selections.length % COLORS.length];

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillRect(x, y, width, height);
      ctx.globalCompositeOperation = 'source-over';

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 / zoom;
      ctx.strokeRect(x, y, width, height);
    }
  };

  useEffect(() => { draw(); }, [startPos, currentPos, zoom, selections, rotation]);

  const handleStart = (e: any) => {
    if (isProcessing) return;
    
    if (e.touches && e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const mid = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
      setInitialDistance(dist);
      setInitialZoom(zoom);
      setInitialMidpoint(mid);
      setInitialOffset(offset);
      setStartPos(null);
      return;
    }

    const pos = getPos(e);
    setStartPos(pos);
    setCurrentPos(pos);
  };

  const handleMove = (e: any) => {
    if (e.touches && e.touches.length === 2 && initialDistance !== null && initialMidpoint) {
      // Handle Zoom
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / initialDistance;
      setZoom(Math.min(10, Math.max(1, initialZoom * factor)));

      // Handle Pan
      const mid = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
      setOffset({
        x: initialOffset.x + (mid.x - initialMidpoint.x),
        y: initialOffset.y + (mid.y - initialMidpoint.y)
      });
      return;
    }

    if (!startPos) return;
    const pos = getPos(e);
    setCurrentPos(pos);
  };

  const handleEnd = () => {
    setInitialDistance(null);
    setInitialMidpoint(null);
    if (!startPos || !currentPos) return;
    
    const x = Math.min(startPos.x, currentPos.x);
    const y = Math.min(startPos.y, currentPos.y);
    const width = Math.abs(startPos.x - currentPos.x);
    const height = Math.abs(startPos.y - currentPos.y);
    
    if (width > 5 && height > 5) {
      setSelections(prev => [...prev, {
        id: Date.now().toString(),
        rect: { x, y, width, height },
        color: COLORS[prev.length % COLORS.length]
      }]);
    }
    setStartPos(null);
  };

  const getPos = (e: any): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    let x = (clientX - rect.left) * (canvas.width / rect.width);
    let y = (clientY - rect.top) * (canvas.height / rect.height);
    
    return { x, y };
  };

  const rotateImage = () => {
    setRotation(r => (r + 90) % 360);
    setSelections([]); 
  };

  const handleProcess = () => {
    if (selections.length === 0 || !imgRef.current) return;
    const img = imgRef.current;
    
    const rotatedCanvas = document.createElement('canvas');
    const isVertical = rotation === 90 || rotation === 270;
    rotatedCanvas.width = isVertical ? img.naturalHeight : img.naturalWidth;
    rotatedCanvas.height = isVertical ? img.naturalWidth : img.naturalHeight;
    
    const rCtx = rotatedCanvas.getContext('2d')!;
    rCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
    rCtx.rotate((rotation * Math.PI) / 180);
    rCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

    const natScaleX = rotatedCanvas.width / canvasRef.current!.width;
    const natScaleY = rotatedCanvas.height / canvasRef.current!.height;

    const results = selections.map(s => {
      const cropCanvas = document.createElement('canvas');
      const pad = 20; 
      
      const sourceX = s.rect.x * natScaleX;
      const sourceY = s.rect.y * natScaleY;
      const sourceW = s.rect.width * natScaleX;
      const sourceH = s.rect.height * natScaleY;
      const padScaled = pad * natScaleX;

      cropCanvas.width = sourceW + (padScaled * 2);
      cropCanvas.height = sourceH;
      
      const ctx = cropCanvas.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
      
      ctx.drawImage(
        rotatedCanvas,
        sourceX, sourceY, sourceW, sourceH,
        padScaled, 0, sourceW, sourceH
      );
      return { 
        crop: cropCanvas, 
        selection: { 
          ...s, 
          rect: { x: sourceX, y: sourceY, width: sourceW, height: sourceH } 
        } 
      };
    });
    onBatchFinished(results);
  };

  const getRotatedStyles = () => {
    return {
      transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
      transition: startPos || initialDistance ? 'none' : 'transform 0.3s ease-out'
    };
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col overflow-hidden animate-in fade-in duration-200">
      <div className="p-4 bg-zinc-950 border-b border-zinc-900 flex flex-col space-y-4 z-20 shadow-2xl">
        <div className="flex justify-between items-center gap-4">
          <button onClick={onCancel} className="text-zinc-500 text-[10px] font-black uppercase bg-zinc-900 px-6 py-3 rounded-2xl active:scale-95 transition-all">Cancel</button>
          
          <div className="flex-grow flex justify-center">
            <button 
              onClick={rotateImage}
              className="text-zinc-400 text-[10px] font-black uppercase bg-zinc-900 px-6 py-3 rounded-2xl active:scale-95 transition-all flex items-center gap-2"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              Rotate
            </button>
          </div>

          <button 
            onClick={() => setSelections(s => s.slice(0, -1))}
            disabled={selections.length === 0}
            className="text-zinc-400 text-[10px] font-black uppercase bg-zinc-900 px-6 py-3 rounded-2xl disabled:opacity-20 active:scale-95 transition-all"
          >
            Undo
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-grow relative bg-zinc-950 overflow-hidden flex items-center justify-center p-2">
        {/* Zoom Controls Overlayed on Image Area */}
        <div className="absolute top-4 right-4 z-30 flex bg-zinc-900/80 backdrop-blur-md rounded-2xl p-1 border border-zinc-800 shadow-xl">
          <button onClick={() => setZoom(z => Math.max(1, z - 0.5))} className="w-10 h-10 text-white font-bold text-xl active:scale-90">-</button>
          <div className="px-2 flex items-center text-[9px] font-black text-indigo-400 uppercase whitespace-nowrap">{zoom.toFixed(1)}x</div>
          <button onClick={() => setZoom(z => Math.min(10, z + 0.5))} className="w-10 h-10 text-white font-bold text-xl active:scale-90">+</button>
        </div>

        <div className="relative origin-center" style={getRotatedStyles()}>
          <img 
            ref={imgRef}
            src={imageSrc} 
            className="max-w-[85vw] max-h-[75vh] rounded shadow-2xl pointer-events-none select-none border border-zinc-800" 
            onLoad={(e: any) => {
              canvasRef.current!.width = e.target.width;
              canvasRef.current!.height = e.target.height;
            }} 
          />
          <canvas 
            ref={canvasRef} 
            className="absolute inset-0 touch-none cursor-crosshair" 
            onMouseDown={handleStart} onMouseMove={handleMove} onMouseUp={handleEnd} onTouchStart={handleStart} onTouchMove={handleMove} onTouchEnd={handleEnd} 
          />
        </div>
      </div>

      <div className="p-6 bg-zinc-950 border-t border-zinc-900 shadow-2xl">
        {selections.length > 0 ? (
          <button 
            onClick={handleProcess}
            className="w-full bg-indigo-600 text-white font-black py-5 rounded-[2rem] shadow-xl active:scale-95 transition-all uppercase tracking-[0.2em] text-xs border border-indigo-400/30"
          >
            Extract {selections.length} Selection{selections.length > 1 ? 's' : ''}
          </button>
        ) : (
          <div className="text-center py-2">
            <p className="text-zinc-600 text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Draw rectangles over numbers to capture</p>
          </div>
        )}
      </div>

      {isProcessing && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-xl z-[60] flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-6"></div>
          <p className="text-white text-[11px] font-black uppercase tracking-[0.5em] animate-pulse text-center px-10">Capturing data points...</p>
        </div>
      )}
    </div>
  );
};

export default ImagePainter;
