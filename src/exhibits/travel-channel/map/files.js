const files = import.meta.glob("./**/*.{avif,webp,png,jpg,svg,woff2,mp4,webm,vtt}", { eager: true, query: "?url", import: "default" });

export const fileOf = (name) => files[`./${name}`];
