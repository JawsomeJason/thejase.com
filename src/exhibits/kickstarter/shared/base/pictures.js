const files = import.meta.glob('../files/*.{avif,mp4,vtt}', { eager: true, query: '?url', import: 'default' })

export const picture = name => files[`../files/${name}`]
