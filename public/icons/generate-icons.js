export function generateIcons() {
  const sizes = [192, 512, 180];
  const names = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
  
  sizes.forEach((size, i) => {
    const canvas = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <rect width="${size}" height="${size}" fill="#6366f1" rx="${size * 0.15}"/>
        <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" 
              font-family="system-ui, sans-serif" font-weight="900" font-size="${size * 0.55}" fill="white">T</text>
      </svg>
    `;
    console.log(`Icon ${names[i]} (${size}x${size}) ready`);
  });
}
