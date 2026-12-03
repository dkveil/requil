export const focusIfConnected = (element: HTMLElement | null) => {
  if (element?.isConnected) element.focus();
};
