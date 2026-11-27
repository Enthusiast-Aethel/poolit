import React, { useState } from "react";
import Icon from "./Icon";

/**
 * HeroBanner Component - KCB-style hero banner with gradient overlay
 * 
 * Props:
 * - imageSrc?: string        // Background image URL (optional)
 * - objectPosition?: string  // CSS object-position (default: "center")
 * - title: string           // Primary headline
 * - eyebrow?: string        // Optional gold accent badge label
 * - subtitle?: string       // Supporting line
 * - actions?: ReactNode[]   // Optional action buttons
 * - className?: string      // Additional Tailwind classes
 * - onImageError?: () => void // Optional callback when image fails to load
 */
export default function HeroBanner({
  imageSrc,
  objectPosition = "center",
  title,
  eyebrow,
  subtitle,
  actions,
  className = "",
  onImageError,
}) {
  const [imgError, setImgError] = useState(false);

  // Handle image load error - hide image, show gradient
  const handleError = () => {
    setImgError(true);
    if (onImageError) onImageError();
  };

  // Determine if we should show the image layer
  const showImage = imageSrc && !imgError;

  return (
    <div className={`relative overflow-hidden rounded-xl shadow-md ${className}`}>
      {/* Background image layer - hidden on error or if no image */}
      {showImage && (
        <img
          src={imageSrc}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover`}
          style={{ objectPosition }}
          onError={handleError}
        />
      )}

      {/* Gradient overlay - always visible as fallback or enhancement */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#093E3B] to-[#136B64] opacity-80" />

      {/* Decorative blur circle (subtle accent) */}
      <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-secondary-container/15 blur-3xl pointer-events-none" />

      {/* Content layer */}
      <div className="relative z-10 p-6 lg:p-8 max-w-2xl">
        {/* Gold eyebrow badge */}
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C89B3C]/20 text-[#C89B3C] font-label-sm text-label-sm mb-3">
            <Icon name="bolt" fill className="text-[14px]" />
            {eyebrow}
          </span>
        )}

        {/* Title */}
        <h2 className="font-headline-lg text-headline-lg font-bold text-white tracking-tight mb-2">
          {title}
        </h2>

        {/* Subtitle */}
        {subtitle && (
          <p className="font-body-md text-body-md text-white/90 mb-4 max-w-md">
            {subtitle}
          </p>
        )}

        {/* Action buttons */}
        {actions && (
          <div className="flex flex-wrap items-center gap-3">
            {actions.map((action, idx) => (
              <React.Fragment key={idx}>
                {action}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}