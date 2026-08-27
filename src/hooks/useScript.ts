import { useState, useEffect } from 'react';

// Keeps track of script status across all components
const scriptStatuses: Record<string, 'loading' | 'ready' | 'error'> = {};

export function useScript(src: string) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(() => {
    if (typeof window === 'undefined') return 'loading';
    return scriptStatuses[src] || 'loading';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (scriptStatuses[src] === 'ready' || scriptStatuses[src] === 'error') {
      setStatus(scriptStatuses[src]);
      return;
    }

    // Look for existing script tag to handle HMR or other duplicate load scenarios
    let script = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.setAttribute('data-status', 'loading');
      document.body.appendChild(script);

      const setAttributeFromEvent = (event: Event) => {
        const scriptStatus: 'ready' | 'error' = event.type === 'load' ? 'ready' : 'error';
        script?.setAttribute('data-status', scriptStatus);
      };

      script.addEventListener('load', setAttributeFromEvent);
      script.addEventListener('error', setAttributeFromEvent);
    } else {
      const currentStatus = script.getAttribute('data-status') as 'loading' | 'ready' | 'error' | null;
      if (currentStatus === 'ready' || currentStatus === 'error') {
        setStatus(currentStatus);
        scriptStatuses[src] = currentStatus;
        return;
      }
    }

    const handleScript = (e: Event) => {
      const newStatus = e.type === 'load' ? 'ready' : 'error';
      scriptStatuses[src] = newStatus;
      setStatus(newStatus);
    };

    script.addEventListener('load', handleScript);
    script.addEventListener('error', handleScript);

    return () => {
      if (script) {
        script.removeEventListener('load', handleScript);
        script.removeEventListener('error', handleScript);
      }
    };
  }, [src]);

  return status;
}
