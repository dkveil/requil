import { useCopyText } from '@features/shortcuts';
import { COPIED_LABEL, COPY_ADDRESS_LABEL, NEXT_ROW_LABEL, PREVIOUS_ROW_LABEL } from '../list-view.constants';

type ListDetailsNavProps = {
  address: string;
  hasPrevious: boolean;
  hasNext: boolean;
  onStep: (step: number) => void;
};

export const ListDetailsNav = ({ address, hasPrevious, hasNext, onStep }: ListDetailsNavProps) => {
  const { isCopied, copy } = useCopyText();
  return (
    <div className="bp-list-details-nav">
      <button type="button" className="bp-list-copy" title={address} onClick={() => copy(address)}>
        {isCopied ? COPIED_LABEL : COPY_ADDRESS_LABEL}
      </button>
      <button type="button" className="bp-list-step" aria-label={PREVIOUS_ROW_LABEL} title={PREVIOUS_ROW_LABEL} disabled={!hasPrevious} onClick={() => onStep(-1)}>
        ↑
      </button>
      <button type="button" className="bp-list-step" aria-label={NEXT_ROW_LABEL} title={NEXT_ROW_LABEL} disabled={!hasNext} onClick={() => onStep(1)}>
        ↓
      </button>
    </div>
  );
};
