'use client';

import { useEffect, useState } from 'react';
import { Film, X } from 'lucide-react';
import './TrailerModalButton.css';

interface Props {
  trailerKey: string;
  title: string;
}

export default function TrailerModalButton({ trailerKey, title }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => setOpen(true)}
      >
        <Film size={15} /> Trailer
      </button>

      {open && (
        <div
          className="trailer-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} Trailer`}
          onClick={() => setOpen(false)}
        >
          <div className="trailer-modal__box" onClick={e => e.stopPropagation()}>
            <div className="trailer-modal__head">
              <span className="trailer-modal__title">{title} · Official Trailer</span>
              <button
                type="button"
                className="trailer-modal__close"
                onClick={() => setOpen(false)}
                aria-label="Close trailer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="trailer-modal__frame-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0`}
                title={`${title} Official Trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="trailer-modal__iframe"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
