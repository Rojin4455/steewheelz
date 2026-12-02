// The storefront follows the studio's calendar in India.
export const isChristmasEdition =
  new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()) === '12'
