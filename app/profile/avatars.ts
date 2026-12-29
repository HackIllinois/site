import type { AvatarItem } from "./AvatarCarousel";

const BASE =
    "https://raw.githubusercontent.com/HackIllinois/adonix-metadata/refs/heads/main/avatars";

export const avatarUrlOf = (id: string) => `${BASE}/${id}.png`;

/** PLACEHOLDER: these are the 2026 avatars. Replace them with the 2027 ones. */
export const avatarItems: AvatarItem[] = [1, 2, 3, 4, 5].map(n => ({
    id: `character${n}`,
    src: avatarUrlOf(`character${n}`)
}));
