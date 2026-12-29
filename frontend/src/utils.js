export const rupiah = (n) => `Rp${(n || 0).toLocaleString('id-ID')}`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatTime = (iso) => {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const errorMessage = (err) =>
  err.response?.data?.message || (err.response ? 'Terjadi gangguan. Coba lagi.' : 'Tidak bisa terhubung ke server. Periksa koneksimu.');

export const productsUrl = (params) => `/products?${new URLSearchParams(params)}`;

// Hanya path internal, supaya ?next= tidak bisa mengarahkan ke situs lain
export const safeNext = (value) => (/^\/(?![/\\])/.test(value || '') ? value : '/');

// Perkecil foto di browser → data URL JPEG
export const compressImage = async (file, maxSize = 1280, quality = 0.75) => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
};
