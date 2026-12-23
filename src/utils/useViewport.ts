import { useLayoutEffect, useState } from 'react';

const measure = () => ({ w: window.innerWidth, h: window.innerHeight });

export function useViewport() {
  const [size, setSize] = useState(measure);
  useLayoutEffect(() => {
    const resize = () => setSize(measure());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return size;
}
