import { setViewKindMatcher } from '@entities/project';
import { getViewCapabilities } from '@features/views/view-capabilities';

export const registerViewKindMatcher = () =>
  setViewKindMatcher((context, kind) => {
    const showsKind = getViewCapabilities(context.view.type)?.showsKind;
    return showsKind ? showsKind(context, kind) : null;
  });
