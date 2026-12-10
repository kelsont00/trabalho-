export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export function validatePhoto(file: Pick<File, 'type' | 'size'>) {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Escolhe uma fotografia JPG, PNG ou WebP.');
  if (file.size === 0 || file.size > 10 * 1024 * 1024) throw new Error('A fotografia deve ter até 10 MB e não pode estar vazia.');
}
export async function photoDataUrl(file: File): Promise<string> {
  validatePhoto(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível abrir a fotografia.'));
    reader.onerror = () => reject(new Error('Não foi possível abrir a fotografia.'));
    reader.readAsDataURL(file);
  });
}