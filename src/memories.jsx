import React from 'react'

// Swap any file in public/memories and update its description here.
// Source photos can be any aspect ratio. The prints crop to a centered square.
export const memories = {
  starlight: ['starlight.webp', 'Two people sharing a sunset under a shooting star'],
  shore: ['shore.webp', 'A couple walking hand in hand along a sunlit shore'],
  morning: ['morning.webp', 'Flowers and two cups by a sunny window'],
  lanterns: ['lanterns.webp', 'Glowing lanterns floating over a lake at night'],
  home: ['home.webp', 'A winding path through poppies to a hillside home'],
}

export function Print({ name, priority = false }) {
  const [file, description] = memories[name]
  return <span className="print">
    <img src={'/memories/' + file} width="640" height="640" alt={description}
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />
    <svg className="signature" viewBox="0 0 56 36" aria-hidden="true">
      <path d="M29 31C26 28 3 14 10 7C15 2 23 10 26 16C29 8 41-1 46 6C51 13 31 26 25 33" />
      <path d="M28 28C22 23 10 12 13 9C16 6 22 12 25 18M28 16Q39 2 44 7" />
    </svg>
  </span>
}
