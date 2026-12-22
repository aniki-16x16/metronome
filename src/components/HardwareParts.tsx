import React, { useId } from 'react'

export const CornerScrew: React.FC<{ className?: string }> = ({ className }) => {
  const gradId = useId()
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ? `corner-screw ${className}` : 'corner-screw'}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#c7c1b8" />
          <stop offset="55%" stopColor="#7a746c" />
          <stop offset="100%" stopColor="#3c3732" />
        </radialGradient>
      </defs>
      {/* Recessed socket bevel */}
      <circle cx="12" cy="12" r="11" fill="rgba(255,250,242,0.45)" />
      <circle cx="12" cy="12" r="10.2" fill="#443d35" />
      {/* Metallic screw head */}
      <circle cx="12" cy="12" r="8.8" fill={`url(#${gradId})`} stroke="#2c2620" strokeWidth="0.8" />
      {/* Phillips cross slot */}
      <path
        d="M 10.7 6.8 L 13.3 6.8 L 13.3 10.7 L 17.2 10.7 L 17.2 13.3 L 13.3 13.3 L 13.3 17.2 L 10.7 17.2 L 10.7 13.3 L 6.8 13.3 L 6.8 10.7 L 10.7 10.7 Z"
        fill="#26221e"
        transform="rotate(4 12 12)"
      />
    </svg>
  )
}

export const SpeakerGrille: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <div className={`speaker-grille speaker-grille--${side}`} aria-hidden="true">
    <span className="speaker-slot" />
    <span className="speaker-slot" />
    <span className="speaker-slot" />
    <span className="speaker-slot" />
  </div>
)

export const HeaderStripes: React.FC = () => (
  <div className="header-stripes" aria-hidden="true">
    <div className="stripe stripe--terracotta" />
    <div className="stripe stripe--ochre" />
  </div>
)

export const FooterStripes: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <div className={`footer-stripes footer-stripes--${side}`} aria-hidden="true">
    <div className="footer-stripe footer-stripe--terracotta" />
    <div className="footer-stripe footer-stripe--ochre" />
  </div>
)
