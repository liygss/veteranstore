import { useState } from 'react';

const ProductImage = ({ src, alt = '', className = '', ...rest }) => {
  const [failed, setFailed] = useState(null);
  return src && failed !== src ? (
    <img src={src} alt={alt} onError={() => setFailed(src)} className={`object-cover bg-line ${className}`} {...rest} />
  ) : (
    <div className={`bg-[#E9EAE4] text-muted flex items-center justify-center ${className}`} role="img" aria-label={alt || 'Foto tidak tersedia'}>
      <i className="fa-solid fa-image" aria-hidden="true"></i>
    </div>
  );
};

export default ProductImage;
