import type { TreeNode } from '../model/build-tree-nodes';
import { readValue } from '../model/read-value';
import { useTreeViewContext } from './tree-view-context';

type ScreenPreviewProps = { node: TreeNode };

export const ScreenPreview = ({ node }: ScreenPreviewProps) => {
  const { model, screenRenderer: Renderer } = useTreeViewContext();
  const { screen } = model.config;
  if (!screen || !Renderer) return null;
  const value = readValue(node.data, screen.field);
  if (!value) return null;
  return <Renderer value={value} entity={node.entity} bundle={model.bundle} isOn={model.isOn} />;
};
