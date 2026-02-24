
import React, { useState, useRef, useEffect } from 'react';
import { ExtractedNumber } from '../types';

interface ReviewScreenProps {
  imageSrc: string;
  initialNumbers: ExtractedNumber[];
  onConfirm: (numbers: ExtractedNumber[]) => void;
  onCancel: () => void;
}

const ReviewScreen: React.FC<ReviewScreenProps> = ({ imageSrc, initialNumbers, onConfirm, onCancel }) => {
  const [numbers, setNumbers] = useState<ExtractedNumber[]>(initialNumbers);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCropId, setShowCropId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Draw rectangles
      numbers.forEach(num => {
        if (num.rect) {
          ctx.strokeStyle = num.color;
          ctx.lineWidth = 8;
          ctx.strokeRect(num.rect.x, num.rect.y, num.rect.width, num.rect.height);
          ctx.fillStyle = `${num.color}33`;
          ctx.fillRect(num.rect.x, num.rect.y, num.rect.width, num.rect.height);
        }
      });
    };
  }, [imageSrc, numbers]);

  const handleRemove = (id: string) => {
    setNumbers(prev => prev.filter(n => n.id !== id));
  };

  const handleEdit = (num: ExtractedNumber) => {
    setEditingId(num.id);
    setEditValue(num.value.toString());
  };

  const saveEdit = () => {
    if (editingId) {
      setNumbers(prev => prev.map(n => n.id === editingId ? { ...n, value: parseFloat(editValue) || 0 } : n));
      setEditingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
      {/* Header */}
      <header className="p-4 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between shadow-2xl">
        <button onClick={onCancel} className="text-zinc-500 text-[10px] font-black uppercase bg-zinc-900 px-5 py-3 rounded-2xl">Back</button>
        <h2 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Review Extractions</h2>
        <button onClick={() => onConfirm(numbers)} className="bg-indigo-600 text-white text-[10px] font-black uppercase px-6 py-3 rounded-2xl shadow-lg shadow-indigo-600/20">Confirm</button>
      </header>

      {/* Image View */}
      <div className="flex-grow relative bg-zinc-950 overflow-auto flex items-center justify-center p-4 border-b border-zinc-900" ref={containerRef}>
        <div className="relative" style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}>
          <canvas ref={canvasRef} className="max-w-full h-auto rounded-lg shadow-2xl border border-zinc-800" />
        </div>
        
        {/* Zoom Controls */}
        <div className="absolute bottom-6 right-6 flex flex-col space-y-2">
          <button onClick={() => setZoom(z => Math.min(5, z + 0.5))} className="w-12 h-12 bg-zinc-900/80 backdrop-blur-md border border-zinc-800 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-xl">+</button>
          <button onClick={() => setZoom(z => Math.max(0.5, z - 0.5))} className="w-12 h-12 bg-zinc-900/80 backdrop-blur-md border border-zinc-800 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-xl">-</button>
        </div>
      </div>

      {/* Numbers List */}
      <div className="h-1/3 bg-zinc-950 overflow-y-auto p-4 space-y-3">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Detected Values</span>
          <span className="text-[9px] text-zinc-800 font-black">{numbers.length} ITEMS</span>
        </div>
        
        <div className="grid grid-cols-1 gap-2">
          {numbers.map(num => (
            <div key={num.id} className="flex flex-col bg-zinc-900/40 border border-zinc-800/50 rounded-2xl overflow-hidden transition-all">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center space-x-4">
                  <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: num.color }}></div>
                  {editingId === num.id ? (
                    <input 
                      autoFocus
                      type="number" 
                      value={editValue} 
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                      className="bg-zinc-800 text-white font-mono text-xl font-bold px-3 py-1 rounded-lg border border-indigo-500 outline-none w-32"
                    />
                  ) : (
                    <div>
                      <span className="block text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">{num.label}</span>
                      <span className="text-white text-2xl font-mono font-bold tracking-tighter">{num.value.toLocaleString()}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  {num.cropUrl && (
                    <button 
                      onClick={() => setShowCropId(showCropId === num.id ? null : num.id)} 
                      className={`p-3 rounded-xl transition-all ${showCropId === num.id ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                  )}
                  <button onClick={() => handleEdit(num)} className="p-3 bg-zinc-800 text-zinc-400 rounded-xl hover:text-white transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                  </button>
                  <button onClick={() => handleRemove(num.id)} className="p-3 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
              
              {showCropId === num.id && num.cropUrl && (
                <div className="px-4 pb-4 animate-in slide-in-from-top duration-200">
                  <div className="bg-white p-2 rounded-xl shadow-inner flex items-center justify-center">
                    <img src={num.cropUrl} alt="Crop" className="max-h-20 object-contain" />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ReviewScreen;
