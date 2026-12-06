import type { BuiltPromptTexts } from '../model/built-prompt-texts';

type BuiltPrompt = { isCopied: boolean; canCopy: boolean; copyPrompt: () => Promise<void> };

type BuiltPromptItemProps = { prompt: BuiltPrompt; texts: BuiltPromptTexts };

export const BuiltPromptItem = ({ prompt, texts }: BuiltPromptItemProps) =>
  prompt.canCopy ? (
    <button type="button" role="menuitem" data-bp-action="copy-built-prompt" onClick={() => void prompt.copyPrompt()}>
      <span aria-live="polite">{prompt.isCopied ? texts.copied : texts.label}</span>
      <small>{texts.hint}</small>
    </button>
  ) : null;
