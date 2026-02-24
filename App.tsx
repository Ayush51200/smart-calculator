
import React, { useState } from 'react';
import { CalcMode, ExtractedNumber } from './types';
import ManualCalculator from './components/ManualCalculator';
import SmartExtractor from './components/SmartExtractor';
import ReviewScreen from './components/ReviewScreen';

const App: React.FC = () => {
  const [mode, setMode] = useState<CalcMode>(CalcMode.MANUAL);
  const [passedValue, setPassedValue] = useState<string | null>(null);
  const [passedExpression, setPassedExpression] = useState<string | null>(null);
  const [savedNumbers, setSavedNumbers] = useState<ExtractedNumber[]>([]);
  const [discoveredItems, setDiscoveredItems] = useState<ExtractedNumber[]>([]);
  const [reviewData, setReviewData] = useState<{ image: string; numbers: ExtractedNumber[] } | null>(null);

  const handleNumberSelectFromAI = (item: ExtractedNumber) => {
    setSavedNumbers(prev => {
      if (prev.find(n => n.id === item.id)) return prev;
      return [item, ...prev];
    });
  };

  const handleBatchDetected = (nums: ExtractedNumber[]) => {
    setSavedNumbers(prev => {
      const newItems = nums.filter(n => !prev.find(p => p.id === n.id));
      return [...newItems, ...prev];
    });
  };

  const startReview = (image: string, numbers: ExtractedNumber[]) => {
    setReviewData({ image, numbers });
    setMode(CalcMode.REVIEW);
  };

  const finishReview = (finalNumbers: ExtractedNumber[]) => {
    // Add to stash (discoveredItems)
    setDiscoveredItems(prev => {
      const newItems = finalNumbers.filter(n => !prev.find(p => p.id === n.id));
      return [...newItems, ...prev];
    });
    // Automatically store in Contextual Bank (savedNumbers)
    handleBatchDetected(finalNumbers);
    
    setMode(CalcMode.AI);
    setReviewData(null);
  };

  const handleQuickOp = (expr: string) => {
    try {
      // Evaluate the expression to get the result
      const cleanExpr = expr.replace(/×/g, '*').replace(/÷/g, '/');
      const result = eval(cleanExpr);
      setPassedValue(String(Number(result.toFixed(8))));
      setPassedExpression(expr + ' = ');
    } catch {
      setPassedValue(expr);
      setPassedExpression('');
    }
    setMode(CalcMode.MANUAL);
  };

  const clearAllData = () => {
    setSavedNumbers([]);
    setDiscoveredItems([]);
    setPassedValue(null);
    setPassedExpression(null);
  };

  return (
    <div className="flex flex-col h-screen bg-black text-white max-w-screen-sm mx-auto overflow-hidden font-sans">
      {/* Header */}
      <header className="p-4 flex items-center justify-between border-b border-zinc-900 bg-black/80 backdrop-blur-md z-30">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="font-bold text-lg">Σ</span>
          </div>
          <h1 className="text-lg font-bold tracking-tight">SmartCalc <span className="text-indigo-500 font-black">PRO</span></h1>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={clearAllData}
            className="p-2 text-zinc-600 hover:text-rose-500 transition-colors"
            title="Clear All Data"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
          <div className="flex items-center bg-zinc-900 rounded-full p-1 border border-zinc-800 shadow-inner">
            <button 
              onClick={() => setMode(CalcMode.MANUAL)}
              className={`px-5 py-2 rounded-full text-xs font-black transition-all uppercase tracking-widest ${mode === CalcMode.MANUAL ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-zinc-600'}`}
            >
              Calc
            </button>
            <button 
              onClick={() => setMode(CalcMode.AI)}
              className={`px-5 py-2 rounded-full text-xs font-black transition-all uppercase tracking-widest ${mode === CalcMode.AI ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-zinc-600'}`}
            >
              Scan
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow overflow-hidden relative">
        <div className={`absolute inset-0 transition-all duration-300 transform ${mode === CalcMode.MANUAL ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'}`}>
          <ManualCalculator 
            initialValue={passedValue} 
            initialExpression={passedExpression}
            savedNumbers={savedNumbers}
            onClearValue={() => {
              setPassedValue(null);
              setPassedExpression(null);
            }}
          />
        </div>
        
        <div className={`absolute inset-0 transition-all duration-300 transform ${mode === CalcMode.AI ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'}`}>
          <SmartExtractor 
            onNumberDetected={handleNumberSelectFromAI} 
            onBatchDetected={handleBatchDetected}
            onReviewRequested={startReview}
            existingResults={savedNumbers}
            discoveredItems={discoveredItems}
            setDiscoveredItems={setDiscoveredItems}
            onQuickOp={handleQuickOp}
          />
        </div>

        {mode === CalcMode.REVIEW && reviewData && (
          <ReviewScreen 
            imageSrc={reviewData.image}
            initialNumbers={reviewData.numbers}
            onConfirm={finishReview}
            onCancel={() => {
              setMode(CalcMode.AI);
              setReviewData(null);
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
