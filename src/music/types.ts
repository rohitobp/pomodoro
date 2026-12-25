/** What our own server says about linked music accounts. */
export type Playlist = { id: string; name: string; image: string | null; link: string };
export type Linking = { can: boolean; linked: boolean };
