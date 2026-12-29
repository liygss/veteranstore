import useFetch from '../hooks/useFetch';
import OfferList from './OfferList';
import OrderList from './OrderList';
import { Empty, LoadError, Loading } from './ui/States';

const Orders = () => {
  const { data, loading, error, reload } = useFetch('/orders/my');
  const offers = useFetch('/offers/mine');
  return (
    <div className="page max-w-3xl">
      <h1 className="page-title mb-5">Pesanan saya</h1>
      {offers.data?.length > 0 && (
        <section className="mb-8" aria-labelledby="tawaran">
          <h2 id="tawaran" className="section-title mb-4">Tawaran saya</h2>
          <OfferList offers={offers.data} view="buyer" onChanged={offers.reload} />
        </section>
      )}
      {loading ? <Loading text="Memuat pesanan..." />
        : error ? <LoadError message={error} onRetry={reload} />
        : <OrderList orders={data} view="buyer" onChanged={reload}
            empty={<Empty icon="fa-receipt" title="Tidak ada pesanan di sini" text="Barang yang kamu pesan akan muncul di halaman ini." to="/products" action="Cari barang" />} />}
    </div>
  );
};

export default Orders;
