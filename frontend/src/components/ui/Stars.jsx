const Stars = ({ value, className = 'text-sm' }) => (
  <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`${value} dari 5 bintang`}>
    {[1, 2, 3, 4, 5].map(n => (
      <i key={n} aria-hidden="true" className={`fa-solid fa-star ${n <= Math.round(value) ? 'text-gold' : 'text-line'}`}></i>
    ))}
  </span>
);

export default Stars;
