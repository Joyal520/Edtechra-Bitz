import React, { useState, useEffect, useRef } from 'react';

interface KnowledgeBitzImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export const KnowledgeBitzImage: React.FC<KnowledgeBitzImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  loading = 'lazy'
}) => {
  const resolvedSrc = src || fallbackSrc;
  const [currentSrc, setCurrentSrc] = useState<string>(resolvedSrc);
  const [loaded, setLoaded] = useState<boolean>(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setCurrentSrc(resolvedSrc);
    // If image is already cached by the browser, show it immediately with zero delay
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [resolvedSrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setLoaded(true);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#E3EDF7] md:bg-[#06152B] overflow-hidden">
      {!loaded && (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#E7F0FA] via-[#DCE8F6] to-[#E7F0FA] md:from-[#081B35] md:via-[#0B2342] md:to-[#06152B] animate-pulse"
          aria-hidden="true"
        />
      )}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={loading === 'eager' ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};
