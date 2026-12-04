import { createPortal } from 'react-dom';

import type { PreviewAnchor } from '../hooks/use-link-preview';
import type { LinkPreviewModel } from '../model/link-preview';

type LinkPreviewProps = { anchor: PreviewAnchor; preview: LinkPreviewModel };

export const LinkPreview = ({ anchor, preview }: LinkPreviewProps) =>
  createPortal(
    <div className="bp-link-preview" role="tooltip" data-placement={anchor.placement} style={{ left: anchor.left, top: anchor.top }}>
      <span className="bp-link-preview-kind">{preview.kind}</span>
      <strong>{preview.title}</strong>
      {!!preview.summary && <p>{preview.summary}</p>}
    </div>,
    document.body,
  );
