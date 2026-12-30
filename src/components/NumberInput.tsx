import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { playSoftClick } from '../services/soundService';

export interface NumberInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  buttonClassName?: string;
}

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>((props, ref) => {
  const { className, style, buttonClassName, onChange, step: stepProp, min: minProp, max: maxProp, value, ...rest } = props;

  const getStep = () => {
    const parsed = parseFloat(String(stepProp));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0.1;
  };

  const emitValue = (nextVal: number) => {
    if (!onChange) return;
    const rounded = Math.round(nextVal * 10) / 10;
    const event = {
      target: { value: String(rounded) },
      currentTarget: { value: String(rounded) },
    } as React.ChangeEvent<HTMLInputElement>;
    onChange(event);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!onChange) return;
    playSoftClick();
    const current = parseFloat(String(value)) || 0;
    const max = maxProp !== undefined ? parseFloat(String(maxProp)) : Infinity;
    emitValue(Math.min(current + getStep(), max));
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!onChange) return;
    playSoftClick();
    const current = parseFloat(String(value)) || 0;
    const min = minProp !== undefined ? parseFloat(String(minProp)) : -Infinity;
    emitValue(Math.max(current - getStep(), min));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Allow numbers with at most one figure behind the decimal (e.g., 0.1)
    if (val === '' || /^-?\d*\.?\d{0,1}$/.test(val)) {
      playSoftClick();
      if (onChange) onChange(e);
    }
  };

  const btnStyle =
    buttonClassName ||
    'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300';

  return (
    <div className={`relative flex items-center ${className || ''}`} style={style}>
      <button
        type="button"
        onClick={handleDecrement}
        aria-label="Decrease value"
        className={`absolute left-1 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-lg shadow-2xs border transition-transform active:scale-95 ${btnStyle}`}
        tabIndex={-1}
      >
        <Minus size={16} strokeWidth={2.5} />
      </button>

      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        pattern="[0-9.\-]*"
        value={value}
        onChange={handleChange}
        {...rest}
        className="w-full min-h-[40px] sm:min-h-[44px] px-9 sm:px-12 text-center bg-transparent border-none focus:ring-0 text-base sm:text-lg font-mono text-slate-900"
      />

      <button
        type="button"
        onClick={handleIncrement}
        aria-label="Increase value"
        className={`absolute right-1 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-lg shadow-2xs border transition-transform active:scale-95 ${btnStyle}`}
        tabIndex={-1}
      >
        <Plus size={16} strokeWidth={2.5} />
      </button>
    </div>
  );
});

NumberInput.displayName = 'NumberInput';
