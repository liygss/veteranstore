import { ORDER_TABS } from './orderConfig';

const OrderTabs = ({ orders, tab, setTab }) => (
  <div className="flex gap-2 overflow-x-auto pb-1 mb-5">
    {ORDER_TABS.map(t => {
      const count = orders.filter(o => t.match(o.status)).length;
      const active = tab === t.key;
      return (
        <button key={t.key} onClick={() => setTab(t.key)}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${active ? 'text-white' : 'bg-white text-gray-500 border border-gray-100/80 hover:text-ink'}`}
          style={active ? { background: 'linear-gradient(135deg, #16210F, #2D4A1A)' } : {}}>
          {t.label} {count > 0 && <span className={active ? 'text-white/60' : 'text-gray-300'}>({count})</span>}
        </button>
      );
    })}
  </div>
);

export default OrderTabs;
