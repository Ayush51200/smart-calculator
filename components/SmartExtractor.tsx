
import React, { useState, useRef, useEffect } from 'react';
import { extractNumbersLocally } from '../services/ocrService';
import { ExtractedNumber } from '../types';
import ImagePainter from './ImagePainter';

interface SmartExtractorProps {
  onNumberDetected: (num: ExtractedNumber) => void;
  existingResults: ExtractedNumber[];
  onBatchDetected: (nums: ExtractedNumber[]) => void;
  onReviewRequested: (image: string, numbers: ExtractedNumber[]) => void;
  discoveredItems: ExtractedNumber[];
  setDiscoveredItems: React.Dispatch<React.SetStateAction<ExtractedNumber[]>>;
  onQuickOp: (expr: string) => void;
}

const SmartExtractor: React.FC<SmartExtractorProps> = ({ 
  onNumberDetected, 
  existingResults, 
  onBatchDetected,
  onReviewRequested,
  discoveredItems,
  setDiscoveredItems,
  onQuickOp
}) => {
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [isPainterOpen, setIsPainterOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setRawImage(reader.result as string);
      // We don't clear discoveredItems here because they might have come from previous scans
    };
    reader.readAsDataURL(file);
  };

  const triggerAutoScan = async () => {
    if (!rawImage) return;
    setIsProcessing(true);
    setProgress(0);
    try {
      // isStrip = false because we are scanning the whole page
      const results = await extractNumbersLocally(rawImage, false, (p) => setProgress(p));
      if (results.length > 0) {
        onReviewRequested(rawImage, results);
      } else {
        alert("No numbers detected automatically.");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBatchFinished = async (results: { crop: HTMLCanvasElement; selection: any }[]) => {
    setIsProcessing(true);
    setIsPainterOpen(false);
    setProgress(0);

    const allDetected: ExtractedNumber[] = [];
    try {
      for (let i = 0; i < results.length; i++) {
        // isStrip = true for high accuracy line recognition
        const detected = await extractNumbersLocally(results[i].crop, true);
        if (detected.length > 0) {
          const item = {
            ...detected[0],
            rect: results[i].selection.rect,
            color: results[i].selection.color,
            cropUrl: results[i].crop.toDataURL('image/png')
          };
          allDetected.push(item);
        }
        setProgress(Math.round(((i + 1) / results.length) * 100));
      }
      
      if (allDetected.length === 0) {
        alert("No numbers found. Try adjusting the Scanner Size or zooming in.");
      } else if (rawImage) {
        onReviewRequested(rawImage, allDetected);
      }
      
    } catch (err) {
      console.error("Batch processing failed", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const quickSum = () => {
    if (discoveredItems.length === 0) return;
    const expr = discoveredItems.map(n => n.value).join(' + ');
    onQuickOp(expr);
  };

  const quickAverage = () => {
    if (discoveredItems.length === 0) return;
    const sumExpr = discoveredItems.map(n => n.value).join(' + ');
    const expr = `(${sumExpr}) / ${discoveredItems.length}`;
    onQuickOp(expr);
  };

  const quickSubtract = () => {
    if (discoveredItems.length < 2) return;
    const expr = discoveredItems.map(n => n.value).join(' - ');
    onQuickOp(expr);
  };

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-3 overflow-y-auto pb-40">
      {isPainterOpen && rawImage && (
        <ImagePainter 
          imageSrc={rawImage} 
          onBatchFinished={handleBatchFinished}
          onCancel={() => setIsPainterOpen(false)} 
          isProcessing={isProcessing}
        />
      )}

      <div className="space-y-4">
        {!rawImage ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-6 animate-in fade-in zoom-in-95">
            <div className="w-20 h-20 bg-indigo-600/10 rounded-3xl flex items-center justify-center border border-indigo-500/20">
              <svg className="w-10 h-10 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
            </div>
            <div className="space-y-1">
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Vision Pro</h2>
                <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest px-10">Select photos for offline extraction</p>
            </div>
            <button onClick={() => fileInputRef.current?.click()} className="bg-indigo-600 text-white font-black py-4 px-10 rounded-2xl shadow-xl active:scale-95 transition-all uppercase tracking-widest text-[10px] border border-indigo-500/30">Load Image</button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-zinc-900 p-4 rounded-3xl border border-zinc-800 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">File Loaded</span>
                <button onClick={() => setRawImage(null)} className="text-rose-500 text-[10px] font-black uppercase tracking-widest bg-rose-500/10 px-3 py-1.5 rounded-lg active:scale-95 transition-all">Reset</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={triggerAutoScan} 
                  disabled={isProcessing}
                  className="bg-indigo-600 text-white font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest flex items-center justify-center space-x-2 disabled:opacity-50 shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"
                >
                  {isProcessing ? <span>{progress}%</span> : <span>Full Auto</span>}
                </button>
                <button 
                  onClick={() => setIsPainterOpen(true)}
                  className="bg-zinc-800 text-zinc-300 font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest border border-zinc-700 active:scale-95 transition-all"
                >
                  Precision
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] text-zinc-600 font-black uppercase tracking-[0.3em]">Extracted Stash</span>
                <span className="text-[10px] text-zinc-800 font-black">{discoveredItems.length} FOUND</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {discoveredItems.map(item => (
                  <button 
                    key={item.id}
                    onClick={() => {
                      onNumberDetected(item);
                      setDiscoveredItems(prev => prev.filter(i => i.id !== item.id));
                    }}
                    className="flex items-center justify-between p-5 bg-zinc-900/60 border border-zinc-800/40 rounded-[1.5rem] hover:bg-indigo-600/10 hover:border-indigo-500/30 active:scale-95 transition-all text-left group"
                  >
                    <div className="flex items-center space-x-5">
                      <div className="w-1.5 h-10 rounded-full group-hover:scale-y-125 transition-transform" style={{ backgroundColor: item.color }}></div>
                      <div>
                        <span className="block text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-0.5 opacity-70">Item</span>
                        <span className="text-white text-3xl font-mono font-bold tracking-tighter">{item.value.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 flex items-center justify-center bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/20">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
                    </div>
                  </button>
                ))}
                {discoveredItems.length === 0 && !isProcessing && (
                  <div className="text-center py-20 border border-dashed border-zinc-900 rounded-[2.5rem] text-zinc-800 text-[10px] font-black uppercase tracking-[0.6em]">
                    Shelf Empty
                  </div>
                )}
              </div>
            </div>

            {/* Quick Operations at the bottom */}
            {discoveredItems.length > 0 && (
              <div className="pt-6 border-t border-zinc-900 space-y-3">
                <div className="flex items-center justify-between px-2">
                  <span className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Quick Operations</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={quickSum} className="bg-indigo-600/20 text-indigo-400 font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest border border-indigo-500/20 active:scale-95 transition-all">Sum</button>
                  <button onClick={quickSubtract} className="bg-rose-600/20 text-rose-400 font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest border border-rose-500/20 active:scale-95 transition-all">Sub</button>
                  <button onClick={quickAverage} className="bg-emerald-600/20 text-emerald-400 font-black text-[10px] py-4 rounded-2xl uppercase tracking-widest border border-emerald-500/20 active:scale-95 transition-all">Avg</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartExtractor;
