import type { ImageMetadata } from 'astro';

// Drop photos into src/assets/photos/ using these file names (jpg, jpeg, png or webp).
// Each one appears automatically, resized and compressed, with this alt text.
// Any shot without a file shows a soft placeholder instead.
export const shots: { name: string; alt: string }[] = [
  { name: 'exterior', alt: 'Front of Texas Roots, a renovated 1950s farmhouse in Fredericksburg, Texas' },
  { name: 'living-room', alt: 'Living room with leather sectional and smart TV' },
  { name: 'kitchen', alt: 'Fully equipped kitchen with stainless steel appliances and breakfast bar' },
  { name: 'dining', alt: 'Dining table set for eight' },
  { name: 'bedroom-king', alt: 'King bedroom with shiplap walls' },
  { name: 'bedroom-queen-1', alt: 'Second bedroom with a queen bed' },
  { name: 'bedroom-queen-2', alt: 'Third bedroom with a queen bed' },
  { name: 'front-room', alt: 'Front room with daybed, armchair and small desk' },
  { name: 'bathroom', alt: 'Updated bathroom' },
  { name: 'party-barn', alt: 'Party barn with bar tables, smart TV and ping pong table' },
  { name: 'hot-tub', alt: 'Private hot tub in the backyard' },
  { name: 'fire-pit', alt: 'Backyard fire pit with seating' },
  { name: 'backyard', alt: 'Backyard sitting area with cornhole set' },
];

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG}', { eager: true });

function find(name: string): ImageMetadata | null {
  for (const [path, mod] of Object.entries(files)) {
    const base = path.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase();
    if (base === name) return mod.default;
  }
  return null;
}

export const photos = shots.map((s) => ({ ...s, src: find(s.name) }));
export const photo = (name: string) => photos.find((p) => p.name === name)!;
export const hasPhotos = photos.some((p) => p.src);
