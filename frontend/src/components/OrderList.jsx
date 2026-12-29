import { useState } from 'react';
import { ORDER_TABS } from '../constants';
import OrderCard from './OrderCard';

const OrderList = ({ orders, view, onChanged, empty }) => {
  const [tab, setTab] = useState('active');
  const visible = orders.filter(o => ORDER_TABS.find(t => t.key === tab).match(o.status));
  return (
    <>
      <div className="flex gap-2 overflow-x-auto pb-1 mb-4" role="group" aria-label="Saring pesanan">
        {ORDER_TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
            className={`btn px-4 whitespace-nowrap ${tab === t.key ? 'bg-primary-dark text-white' : 'bg-white border border-line text-muted hover:text-ink'}`}>
            {t.label} ({orders.filter(o => t.match(o.status)).length})
          </button>
        ))}
      </div>
      {visible.length > 0
        ? <div className="space-y-4">{visible.map(o => <OrderCard key={o.id} order={o} view={view} onChanged={onChanged} />)}</div>
        : empty}
    </>
  );
};

export default OrderList;
