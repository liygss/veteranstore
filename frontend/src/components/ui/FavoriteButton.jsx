import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/useApp';

const FavoriteButton = ({ productId, className = '' }) => {
  const { currentUser, favorites, toggleFavorite } = useApp();
  const navigate = useNavigate();
  const liked = favorites.has(productId);
  return (
    <button type="button" aria-pressed={liked} aria-label={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
      onClick={() => (currentUser ? toggleFavorite(productId) : navigate(`/login?next=/product/${productId}`))}
      className={`w-11 h-11 inline-flex items-center justify-center rounded-lg bg-white ${className}`}>
      <i className={`${liked ? 'fa-solid text-red-600' : 'fa-regular text-muted'} fa-heart`} aria-hidden="true"></i>
    </button>
  );
};

export default FavoriteButton;
