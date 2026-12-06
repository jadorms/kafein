export function fileToThumbnail(file: File, maxSide = 800, quality = 0.75): Promise<string> {
  return new Promise((done, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return fail(new Error('Canvas is not available in this browser.'));

      ctx.drawImage(img, 0, 0, w, h); // browsers apply the phone's rotation (EXIF) when drawing
      done(canvas.toDataURL('image/jpeg', quality));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      fail(new Error('The image could not be read.'));
    };

    img.src = url;
  });
}