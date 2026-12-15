// Unsplash photos hotlinked from images.unsplash.com, as the Unsplash API guidelines require,
// with photographer attribution. Downloads were recorded through the Unsplash API when chosen.
export type LandingPhoto = {
  src: string;
  author: string;
  username: string;
  slug: string;
};

export const LANDING_PHOTOS = {
  hero: {
    src: 'https://images.unsplash.com/photo-1761322572550-967ea8c0bfd9',
    author: 'Clay Banks',
    username: 'claybanks',
    slug: 'open-notebook-with-pen-and-pencils-on-desk-n9AaeihA9HI',
  },
  boards: {
    src: 'https://images.unsplash.com/photo-1503551723145-6c040742065b-v2',
    author: 'Patrick Perkins',
    username: 'patrickperkins',
    slug: 'colorful-sticky-notes-pinned-to-board-ETRPjvb0KM0',
  },
  editor: {
    src: 'https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e',
    author: 'Thought Catalog',
    username: 'thoughtcatalog',
    slug: 'person-holding-ballpoint-pen-writing-on-notebook-505eectW54k',
  },
  collaboration: {
    src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c',
    author: 'Annie Spratt',
    username: 'anniespratt',
    slug: 'group-of-people-using-laptop-computer-QckxruozjRg',
  },
  encryption: {
    src: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7',
    author: 'FlyD',
    username: 'flyd2069',
    slug: 'red-padlock-on-black-computer-keyboard-mT7lXZPjk7U',
  },
  selfHost: {
    src: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31',
    author: 'Taylor Vick',
    username: 'tvick',
    slug: 'cable-network-M5tzZtFCOfs',
  },
} satisfies Record<string, LandingPhoto>;

export type LandingPhotoKey = keyof typeof LANDING_PHOTOS;

const REFERRAL = 'utm_source=daylog&utm_medium=referral';

export function photoSrc(photo: LandingPhoto, width: number): string {
  return `${photo.src}?auto=format&fit=crop&w=${width}&q=80`;
}

export function photographerUrl(photo: LandingPhoto): string {
  return `https://unsplash.com/@${photo.username}?${REFERRAL}`;
}

export function photoPageUrl(photo: LandingPhoto): string {
  return `https://unsplash.com/photos/${photo.slug}?${REFERRAL}`;
}
