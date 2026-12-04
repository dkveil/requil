import type { CSSProperties } from 'react';
import { useProjectActions } from '@entities/project';
import type { ConceptMark } from '../model/concept-marks';

type ConceptDotProps = { mark: ConceptMark };

export const ConceptDot = ({ mark }: ConceptDotProps) => {
  const { revealConcept } = useProjectActions();
  const style = { '--bp-mark': mark.color } as CSSProperties;
  return <button type="button" className="bp-concept-mark" data-bp-mark={mark.id} style={style} title={mark.name} aria-label={mark.name} onClick={() => revealConcept(mark.id, null)} />;
};
