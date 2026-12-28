// Kolom JSONB lama kadang berisi string JSON (bukan array). Normalisasi ke array.
export const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export const formatProduct = (row) => row && { ...row, images: toArray(row.images) };
export const formatOrder = (row) => row && { ...row, items: toArray(row.items) };
