import { useEffect, useState } from 'react';
import { documentBlob } from './api.js';

/**
 * An uploaded photo, fetched with the owner's own session.
 *
 * `/uploads/<key>` only serves a car photo to a stranger when the car is active;
 * an owner's draft or paused car is served to the owner alone, which needs the
 * bearer token — and an `<img src>` cannot send one. So the bytes are fetched
 * and handed to the DOM as a blob URL, exactly as `PrivateDocument` does for a
 * document. Null means "no picture to show": no URL, or the bytes are gone.
 */
export function useUploadUrl(url) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    if (!url) {
      setSrc('');
      return undefined;
    }
    let live = true;
    let made = '';
    documentBlob(url)
      .then((blob) => {
        made = URL.createObjectURL(blob);
        if (live) setSrc(made);
        else URL.revokeObjectURL(made);
      })
      .catch(() => {
        if (live) setSrc('');
      });
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [url]);

  return src || '';
}

export default function Photo({ url, alt = '', className = '' }) {
  const src = useUploadUrl(url);
  if (!src) return null;
  return <img className={className} src={src} alt={alt} />;
}
