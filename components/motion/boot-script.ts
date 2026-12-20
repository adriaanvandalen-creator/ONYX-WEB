/** Runs before first paint, so hidden starting states never flash and reduced motion applies at once. */
export const motionBootScript = `(function(){try{document.documentElement.dataset.motion=localStorage.getItem('onyx.motion')||(matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':'full')}catch(e){}})()`;
