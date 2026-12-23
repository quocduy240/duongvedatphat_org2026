import { useState } from 'react';

interface LotusMarkProps {
  className?: string;
}

export function LotusMark({ className = 'w-6 h-6' }: LotusMarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Center petal */}
      <path
        d="M18 5C15.2 10.2 14.4 15.6 18 22C21.6 15.6 20.8 10.2 18 5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Inner side petals */}
      <path
        d="M18 22C13.6 19.6 10.6 15.1 10.3 9.7C14.1 11.7 16.7 15.6 18 22Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M18 22C22.4 19.6 25.4 15.1 25.7 9.7C21.9 11.7 19.3 15.6 18 22Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Outer resting petals */}
      <path
        d="M18 23.2C12.2 23.2 7.2 20.4 4.8 15.6C9.5 16.4 14.1 18.8 18 23.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M18 23.2C23.8 23.2 28.8 20.4 31.2 15.6C26.5 16.4 21.9 18.8 18 23.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Calm base water lines */}
      <path
        d="M8 26.8H28M12 29.8H24"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function DharmaDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-4 text-[#C9963B] ${className}`}
      aria-hidden="true"
    >
      <span className="h-px flex-1 bg-[#E4D9C8]" />
      <LotusMark className="w-5 h-5 text-[#B86B1A]" />
      <span className="h-px flex-1 bg-[#E4D9C8]" />
    </div>
  );
}

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F2EBE0] via-[#E9DEC9] to-[#DFCEB2] text-[#6E2220] p-6 text-center ${className}`}
      >
        <LotusMark className="w-10 h-10 mb-3 opacity-75" />
        <p className="font-serif text-lg font-semibold text-[#2A1E17]">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
