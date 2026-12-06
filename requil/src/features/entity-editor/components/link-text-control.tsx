import { useId, type ChangeEvent } from 'react';
import { optionDomId, useLinkAutocomplete } from '../hooks/use-link-autocomplete';
import { LinkMenu } from './link-menu';

type LinkTextControlProps = {
  isMultiline: boolean;
  rows: number;
  value: string;
  placeholder?: string;
  hasLinks: boolean;
  suggestions?: string[];
  isAutoFocus?: boolean;
  onChange: (value: string) => void;
};

export const LinkTextControl = ({ isMultiline, rows, value, placeholder, hasLinks, suggestions, isAutoFocus, onChange }: LinkTextControlProps) => {
  const suggestionsId = useId();
  const hasSuggestions = !isMultiline && !!suggestions?.length;
  const { listId, setElement, open, matches, active, setActive, refresh, close, insert } = useLinkAutocomplete(hasLinks);
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    onChange(event.target.value);
    refresh();
  };
  const shared = {
    value,
    placeholder,
    'data-autofocus': isAutoFocus || undefined,
    onChange: handleChange,
    onSelect: refresh,
    onBlur: close,
    'aria-autocomplete': hasLinks ? ('list' as const) : undefined,
    'aria-controls': open ? listId : undefined,
    'aria-activedescendant': open ? optionDomId(listId, active) : undefined,
  };
  return (
    <>
      {isMultiline ? <textarea ref={setElement} rows={rows} {...shared} /> : <input ref={setElement} type="text" list={hasSuggestions ? suggestionsId : undefined} {...shared} />}
      {hasSuggestions && (
        <datalist id={suggestionsId}>
          {suggestions?.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      )}
      {open && <LinkMenu listId={listId} anchor={open.anchor} matches={matches} active={active} onHover={setActive} onPick={insert} />}
    </>
  );
};
