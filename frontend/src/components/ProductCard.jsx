import { Link } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { rupiah } from '../utils';
import FavoriteButton from './ui/FavoriteButton';
import ProductImage from './ui/ProductImage';

const ProductCard = ({ product }) => {
  const { currentUser } = useApp();
  const isMine = currentUser && currentUser.id === product.seller?.id;
  const soldOut = product.status !== 'active';

  return (
    <article className="card relative overflow-hidden hover:border-primary transition-colors h-full">
      <Link to={`/product/${product.id}`} className="flex flex-col h-full rounded-xl">
        <div className="relative">
          <ProductImage src={product.images?.[0]} loading="lazy" className={`w-full aspect-square ${soldOut ? 'opacity-50' : ''}`} />
          {soldOut && <span className="badge-gray absolute bottom-2 left-2">Habis</span>}
        </div>
        <div className="p-3 flex flex-col flex-1">
          <h3 className="text-sm font-sans font-medium tracking-normal leading-snug line-clamp-2 min-h-10">{product.name}</h3>
          <p className="price text-base mt-1">{rupiah(product.price)}</p>
          <p className="text-xs text-muted mt-auto pt-2 flex justify-between gap-2">
            <span>{product.condition}</span>
            {product.sold_count > 0 && <span>{product.sold_count} terjual</span>}
          </p>
          <p className="text-xs text-muted mt-1 truncate">{isMine ? 'Barangmu' : product.seller?.name}</p>
        </div>
      </Link>
      {!isMine && <FavoriteButton productId={product.id} className="absolute top-1.5 right-1.5" />}
    </article>
  );
};

export default ProductCard;
