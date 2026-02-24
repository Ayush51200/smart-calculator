
import React, { useState, useEffect } from 'react';
import { CALC_BUTTONS } from '../constants';
import { ExtractedNumber } from '../types';

interface ManualCalculatorProps {
  initialValue?: string | null;
  initialExpression?: string | null;
  savedNumbers: ExtractedNumber[];
  onClearValue?: () => void;
}

const ManualCalculator: React.FC<ManualCalculatorProps> = ({ initialValue, initialExpression, savedNumbers, onClearValue }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [isReset, setIsReset] = useState(true);

  useEffect(() => {
    if (initialValue !== null && initialValue !== undefined) {
      setDisplay(initialValue);
      if (initialExpression) {
        setEquation(initialExpression);
      }
      setIsReset(false);
      if (onClearValue) onClearValue();
    }
  }, [initialValue, initialExpression]);

  const handleAction = (val: string) => {
    if (val === 'C') {
      setDisplay('0');
      setEquation('');
      setIsReset(true);
    } else if (val === '=') {
      try {
        // Use the equation + display as the full expression to evaluate
        const expression = (equation + display).replace(/×/g, '*').replace(/÷/g, '/');
        const result = eval(expression);
        const resultStr = String(Number(result.toFixed(8)));
        setDisplay(resultStr);
        setEquation('');
        setIsReset(true);
      } catch {
        setDisplay('Error');
      }
    } else if (['+', '-', '*', '/', '÷', '×'].includes(val)) {
      const op = val === '*' ? '×' : val === '/' ? '÷' : val;
      // If we just finished a calculation, use the result as the start of the next equation
      setEquation(prev => (prev === '' && isReset ? display : prev + display) + ' ' + op + ' ');
      setDisplay('0'); // Reset display to 0 when operator is pressed
      setIsReset(true);
    } else if (val === '⌫') {
      setDisplay(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
    } else {
      if (isReset) {
        setDisplay(val);
        setIsReset(false);
      } else {
        setDisplay(prev => prev === '0' ? val : prev + val);
      }
    }
  };

  const injectNumber = (num: ExtractedNumber) => {
    setDisplay(String(num.value));
    setIsReset(false);
  };

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-2 overflow-hidden">
      {/* Semantic Bank */}
      <div className="mb-2">
        <div className="flex items-center justify-between px-1 mb-1">
          <span className="text-[8px] font-black text-zinc-700 tracking-widest uppercase">Contextual Bank</span>
        </div>
        <div className="flex space-x-1.5 overflow-x-auto pb-2 scrollbar-hide px-1">
          {savedNumbers.length === 0 ? (
            <div className="flex-grow py-2 text-zinc-900 border border-dashed border-zinc-900 rounded-lg text-[7px] font-black uppercase text-center tracking-widest">Empty</div>
          ) : (
            savedNumbers.map((num) => (
              <button
                key={num.id}
                onClick={() => injectNumber(num)}
                className="flex-shrink-0 flex flex-col items-start p-2 rounded-xl bg-zinc-900 border border-zinc-800 shadow-md min-w-[80px] active:scale-95 transition-all"
              >
                <span className="text-[7px] font-black text-zinc-500 uppercase tracking-tighter mb-0.5 line-clamp-1" style={{ color: num.color }}>{num.label}</span>
                <span className="text-white text-sm font-mono font-bold leading-none">{num.value}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Editable Display Area */}
      <div className="flex-grow flex flex-col justify-end px-4 py-6 bg-zinc-950 rounded-2xl border border-zinc-900/50 mb-2 shadow-inner group">
        <input 
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          placeholder="Expression..."
          className="bg-transparent text-zinc-500 text-sm font-mono text-right w-full outline-none border-none mb-1 placeholder:text-zinc-800"
        />
        <input 
          type="text"
          value={display}
          onChange={(e) => {
            setDisplay(e.target.value);
            setIsReset(false);
          }}
          className="bg-transparent text-white text-6xl font-mono font-bold tracking-tighter w-full text-right leading-none outline-none border-none"
        />
      </div>
      
      {/* Rectangular Grid */}
      <div className="grid grid-cols-4 gap-1 justify-items-stretch pb-2">
        {CALC_BUTTONS.flat().map((btn) => (
          <button
            key={btn}
            onClick={() => handleAction(btn)}
            className={`h-16 rounded-lg flex items-center justify-center text-xl font-black transition-all active:brightness-125 touch-manipulation ${['+', '-', '*', '/', '=', '÷', '×'].includes(btn) ? 'bg-indigo-600 text-white' : btn === 'C' ? 'bg-zinc-800 text-rose-500' : 'bg-zinc-900 text-white'}`}
          >
            {btn === '*' ? '×' : btn === '/' ? '÷' : btn}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ManualCalculator;
