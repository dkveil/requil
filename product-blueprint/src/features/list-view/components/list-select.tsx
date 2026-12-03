import { cn } from '@shared/lib/cn';

type ListSelectOption = { value: string; label: string };

type ListSelectProps = {
  label: string;
  allLabel: string;
  value: string;
  options: ListSelectOption[];
  onChange: (value: string) => void;
};

export const ListSelect = ({ label, allLabel, value, options, onChange }: ListSelectProps) => (
  <label className={cn('bp-list-filter', !!value && 'bp-list-filter-active')}>
    <span>{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);
