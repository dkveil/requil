import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useProjectIndex } from '@entities/project';
import { caretCoordinates, type CaretPoint } from '@shared/lib/caret-coordinates';
import { menuStepIndex } from '@shared/lib/overlay';
import { findLinkQuery, linkReplaceEnd, wikilinkText } from '../model/link-query';
import { filterLinkTargets, linkTargetsOf, type LinkTarget } from '../model/link-targets';

type LinkField = HTMLTextAreaElement | HTMLInputElement;

type OpenQuery = { start: number; query: string; anchor: CaretPoint };

const IME_KEY_CODE = 229;
const INSERT_KEYS = new Set(['Enter', 'Tab']);

const insertAt = (element: LinkField, start: number, end: number, text: string) => {
  element.focus();
  element.setSelectionRange(start, end);
  if (document.execCommand('insertText', false, text)) return;
  element.setRangeText(text, start, end, 'end');
  element.dispatchEvent(new Event('input', { bubbles: true }));
};

export const optionDomId = (listId: string, index: number) => `${listId}-${index}`;

export const useLinkAutocomplete = (isEnabled: boolean) => {
  const listId = useId();
  const elementRef = useRef<LinkField | null>(null);
  const dismissedRef = useRef<number | null>(null);
  const composingRef = useRef(false);
  const index = useProjectIndex();
  const openRef = useRef<OpenQuery | null>(null);
  const [open, setOpenState] = useState<OpenQuery | null>(null);
  const [active, setActive] = useState(0);
  const matches = useMemo(() => (open && index ? filterLinkTargets(linkTargetsOf(index), open.query) : []), [index, open]);
  const shown = open && matches.length ? open : null;
  const latest = useRef({ open: shown, matches, active });
  latest.current = { open: shown, matches, active };

  const setOpen = useCallback((next: OpenQuery | null) => {
    openRef.current = next;
    setOpenState(next);
  }, []);

  const close = useCallback(() => setOpen(null), [setOpen]);

  const refresh = useCallback(() => {
    const element = elementRef.current;
    if (!isEnabled || !element || composingRef.current || document.activeElement !== element) return setOpen(null);
    const caret = element.selectionStart;
    const found = caret != null && caret === element.selectionEnd ? findLinkQuery(element.value, caret) : null;
    if (!found) dismissedRef.current = null;
    if (!found || found.start === dismissedRef.current) return setOpen(null);
    const current = openRef.current;
    if (current?.start === found.start && current.query === found.query) return;
    if (current?.query !== found.query) setActive(0);
    setOpen({ ...found, anchor: current?.start === found.start ? current.anchor : caretCoordinates(element, found.start) });
  }, [isEnabled, setOpen]);

  const insert = useCallback((target: LinkTarget) => {
    const element = elementRef.current;
    const query = latest.current.open;
    if (!element || !query) return;
    const caret = element.selectionStart ?? element.value.length;
    setOpen(null);
    insertAt(element, query.start, linkReplaceEnd(element.value, caret), wikilinkText(target.link));
  }, [setOpen]);

  useEffect(() => {
    const element: HTMLElement | null = elementRef.current;
    if (!isEnabled || !element) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const { open: current, matches: visible, active: selected } = latest.current;
      if (!current || event.isComposing || event.keyCode === IME_KEY_CODE) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismissedRef.current = current.start;
        setOpen(null);
        return;
      }
      const target = visible[selected];
      if (INSERT_KEYS.has(event.key) && !event.shiftKey && target) {
        event.preventDefault();
        event.stopPropagation();
        insert(target);
        return;
      }
      const next = menuStepIndex(event.key, selected, visible.length);
      if (next == null) return;
      event.preventDefault();
      setActive(next);
      document.getElementById(optionDomId(listId, next))?.scrollIntoView({ block: 'nearest' });
    };
    const handleCompositionStart = () => {
      composingRef.current = true;
    };
    const handleCompositionEnd = () => {
      composingRef.current = false;
      refresh();
    };
    element.addEventListener('keydown', handleKeyDown);
    element.addEventListener('compositionstart', handleCompositionStart);
    element.addEventListener('compositionend', handleCompositionEnd);
    return () => {
      element.removeEventListener('keydown', handleKeyDown);
      element.removeEventListener('compositionstart', handleCompositionStart);
      element.removeEventListener('compositionend', handleCompositionEnd);
    };
  }, [isEnabled, insert, refresh, setOpen, listId]);

  const setElement = useCallback((node: LinkField | null) => {
    elementRef.current = node;
  }, []);

  return { listId, setElement, open: shown, matches, active, setActive, refresh, close, insert };
};
