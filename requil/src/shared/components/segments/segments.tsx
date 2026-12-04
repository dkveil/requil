import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@shared/lib/cn';

export type SegmentOption<TValue extends string> = { value: TValue; label: string; content?: ReactNode; attributes?: Record<`data-${string}`, string> };

type SegmentsProps<TValue extends string> = {
  label: string;
  value: TValue;
  options: readonly SegmentOption<TValue>[];
  className?: string;
  onChange: (value: TValue) => void;
};

const STEP_BY_KEY: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export const Segments = <TValue extends string>({ label, value, options, className, onChange }: SegmentsProps<TValue>) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = STEP_BY_KEY[event.key];
    if (!step) return;
    event.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[options.indexOf(next)]?.focus();
  };
  return (
    <div className={cn('bp-segments', className ?? null)} role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          aria-label={option.label}
          title={option.label}
          tabIndex={option.value === value ? 0 : -1}
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          {...option.attributes}
        >
          {option.content ?? option.label}
        </button>
      ))}
    </div>
  );
};
