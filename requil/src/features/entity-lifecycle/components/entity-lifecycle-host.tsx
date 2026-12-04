import { useLifecycleStore } from '../model/lifecycle-store';
import { CreateEntityDialog } from './create-entity-dialog';
import { DeleteEntityDialog } from './delete-entity-dialog';
import '../entity-lifecycle.css';

export const EntityLifecycleHost = () => {
  const create = useLifecycleStore((store) => store.create);
  const remove = useLifecycleStore((store) => store.remove);
  return (
    <>
      {create && <CreateEntityDialog request={create} />}
      {remove && <DeleteEntityDialog request={remove} />}
    </>
  );
};
