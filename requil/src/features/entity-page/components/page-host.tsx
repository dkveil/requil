import { usePage } from '@entities/project';

import { usePageHistory } from '../hooks/use-page-history';
import { EntityPage } from './entity-page';
import '../entity-page.css';

export const PageHost = () => {
  const page = usePage();
  usePageHistory();
  return page ? <EntityPage key={`${page.kind}/${page.id}`} page={page} /> : null;
};
