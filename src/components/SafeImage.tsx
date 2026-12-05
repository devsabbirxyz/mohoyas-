import React, { useState } from 'react';
import { ALL_IMAGE_URLS } from '../content.config';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackIndex?: number;
}

/**
 * Resilient image component per Section 22:
 * If a photo fails to load, automatically falls back to another valid photo
 * from the project's photo list—never renders an empty gray box.
 */
export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackIndex = 0,
  ...rest
}) => {
  const [attempt, setAttempt] = useState(0);

  const candidates = [
    src,
    ...ALL_IMAGE_URLS.filter((u) => u !== src),
  ];

  const activeSrc =
    candidates[(attempt + fallbackIndex) % Math.max(1, candidates.length)] || src;

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => {
        if (attempt < candidates.length - 1) {
          setAttempt((prev) => prev + 1);
        }
      }}
      className={className}
      {...rest}
    />
  );
};
