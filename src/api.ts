import { handleStaticDemoRequest } from './staticDemoApi';

export const IS_STATIC_DEMO =
  import.meta.env.VITE_STATIC_DEMO === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

export async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  if (IS_STATIC_DEMO) {
    return handleStaticDemoRequest<T>(url, options);
  }
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error ${res.status}`);
  }
  return data as T;
}

export function formatMoney(amount: number): string {
  return `${Math.round(amount).toLocaleString('ca-ES')} €`;
}

export function formatCompactMoney(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2).replace('.', ',')}M €`;
  }
  return `${Math.round(amount / 1000)}K €`;
}

export function compressImageToDataUrl(file: File, maxSize = 640, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No s’ha pogut llegir la imatge.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’imatge no vàlid.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File, prefix = 'player'): Promise<string> {
  const dataUrl = await compressImageToDataUrl(file);
  const res = await api<{ url: string }>('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, prefix }),
  });
  return res.url;
}
