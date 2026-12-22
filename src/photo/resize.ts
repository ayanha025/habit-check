// apps/habit/src/photo/resize.ts
export const MAX_SIDE = 1280;
const QUALITY = 0.82;

export function fitSize(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** 앨범 · 카메라 사진을 긴 변 1280 JPEG 로 줄인다(브라우저 전용) */
export async function resizeImage(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // 옵션을 모르는 브라우저는 옵션 없이 다시(방향은 브라우저 기본값을 따른다)
    bitmap = await createImageBitmap(file);
  }
  const { width, height } = fitSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // 투명 PNG 가 JPEG 에서 검게 되지 않게
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  try {
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('사진을 줄이지 못했어요.'))), 'image/jpeg', QUALITY),
    );
  } finally {
    canvas.width = canvas.height = 0; // 메모리 바로 돌려주기(iOS Safari)
  }
}
