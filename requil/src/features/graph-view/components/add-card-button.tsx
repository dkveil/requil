import { Icon } from '@shared/components';

type AddCardButtonProps = { label: string; onAdd: () => void };

const ICON_SIZE_PX = 16;

export const AddCardButton = ({ label, onAdd }: AddCardButtonProps) => (
  <button id="bp-add-card" type="button" className="bp-icon-button" title={label} aria-label={label} onClick={onAdd}>
    <Icon name="card-plus" size={ICON_SIZE_PX} />
  </button>
);
