import type { ImageMetadata } from 'astro';

// Drop photos into src/assets/photos/ using these file names (jpg, jpeg, png or webp).
// Each one appears automatically, resized and compressed, with this alt text.
// Any shot without a file shows a soft placeholder instead.
export const shots: { name: string; alt: string }[] = [
  { name: 'exterior', alt: 'Yellow 1950s farmhouse with white trim, front patio and shade trees at Texas Roots B&B in Fredericksburg' },
  { name: 'living-room', alt: 'Living room with black leather sectional, beamed ceiling and smart TV' },
  { name: 'kitchen', alt: 'Kitchen with stainless steel range, granite counters and black-and-white painted floor' },
  { name: 'open-living', alt: 'Open front room flowing into the kitchen breakfast bar' },
  { name: 'dining', alt: 'Dining table with bench seating under a beamed ceiling, kitchen beyond' },
  { name: 'front-room', alt: 'Front room with daybed, Texas wall art and a small work desk' },
  { name: 'bedroom-king', alt: 'King bedroom with shiplap wall and white bedding' },
  { name: 'bedroom-queen-1', alt: 'Queen bedroom with iron bed frame and bedside lamps' },
  { name: 'bedroom-queen-2', alt: 'Queen bedroom with iron bed and Texas love pillow' },
  { name: 'bathroom', alt: 'Bathroom with walk-in shower, pine walls and glass vessel sink' },
  { name: 'bathroom-2', alt: 'Second bathroom with pine walls and walk-in shower' },
  { name: 'back-patio', alt: 'Back patio with outdoor seating, cornhole and the private hot tub' },
  { name: 'hot-tub', alt: 'Private hot tub beside the house' },
  { name: 'party-barn', alt: 'Texas Roots party barn with barrel bar tables and ping pong' },
  { name: 'barn-inside', alt: 'Inside the party barn: barrel tables, bar stools and Texas decor' },
  { name: 'fire-pit', alt: 'Fire pit surrounded by white Adirondack chairs under pecan trees' },
  { name: 'backyard', alt: 'Backyard with the fire pit circle, Adirondack chairs and the Texas Roots party barn' },
  { name: 'ping-pong', alt: 'Covered ping pong table looking out to the fire pit' },
  { name: 'patio', alt: 'Shaded patio seating outside the French doors' },
  { name: 'front-porch', alt: 'Front porch seating at the yellow farmhouse' },
  { name: 'orchard', alt: 'Persimmon and pecan trees on the grounds around the house' },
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

/** Curated gallery: only the strongest shots, best first (Shirley, Dec 11: no living-room photo). */
export const galleryNames = [
  'party-barn', 'exterior', 'hot-tub', 'fire-pit', 'barn-inside', 'backyard', 'patio',
  'front-room', 'kitchen', 'dining', 'bedroom-king', 'bedroom-queen-1', 'bathroom-2',
];
export const gallery = galleryNames.map(photo);
