export async function composePhotoComparison({ before, after, beforeLabel = 'Xưa', afterLabel = 'Nay' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 900;
  const context = canvas.getContext('2d');
  const images = await Promise.all([before, after].map(async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }));
  images.forEach((image, index) => {
    const halfWidth = canvas.width / 2;
    const ratio = Math.max(halfWidth / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = halfWidth / ratio, height = canvas.height / ratio;
    context.drawImage(image, (image.naturalWidth - width) / 2, (image.naturalHeight - height) / 2, width, height, index * halfWidth, 0, halfWidth, canvas.height);
  });
  context.fillStyle = '#fff';
  context.fillRect(798, 0, 4, canvas.height);
  context.font = '600 29px Arial, sans-serif';
  context.textBaseline = 'middle';
  [beforeLabel, afterLabel].forEach((label, index) => {
    const value = String(label || (index ? 'Nay' : 'Xưa')).slice(0, 80);
    const x = index * 800 + 24, y = 820;
    const width = Math.min(752, context.measureText(value).width + 32);
    context.fillStyle = '#171717dd'; context.fillRect(x, y, width, 53);
    context.fillStyle = '#fff'; context.fillText(value, x + 16, y + 27, width - 32);
  });
  return canvas.toDataURL('image/jpeg', .89);
}
