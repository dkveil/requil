import { useEffect, useState } from 'react';

export const useInView = (element: Element | null) => {
  const [hasBeenSeen, setHasBeenSeen] = useState(false);
  useEffect(() => {
    if (!element || hasBeenSeen) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setHasBeenSeen(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, hasBeenSeen]);
  return hasBeenSeen;
};
