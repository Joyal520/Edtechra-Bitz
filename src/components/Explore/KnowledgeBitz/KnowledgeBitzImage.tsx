import React, { useState, useEffect } from 'react';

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
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallbackSrc);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setLoaded(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setLoaded(true);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#06152B] overflow-hidden">
      {!loaded && (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#081B35] via-[#0B2342] to-[#06152B] animate-pulse"
          aria-hidden="true"
        />
      )}
      <img
        src={currentSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-all duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};
