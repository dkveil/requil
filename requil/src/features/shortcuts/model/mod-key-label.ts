const isApplePlatform = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export const modKeyLabel = () => (isApplePlatform() ? '⌘' : 'Ctrl');
