// Tombol & petunjuk per status. Harus sejalan dengan fungsi order_action dan
// settle_stale_orders di backend/db/006_nego_bayar_sengketa.sql, serta 007_kurir.sql
const isTransfer = (o) => o.payment_method === 'transfer';
const isCourier = (o) => o.delivery_method === 'courier';
const isDelivery = (o) => o.delivery_method !== 'meetup'; // diantar penjual atau kurir
const needsPayment = (o) => isTransfer(o) && ['unpaid', 'rejected'].includes(o.payment_status);
const isSettled = (o) => !isTransfer(o) || o.payment_status === 'paid';
const isOngoing = (o) => ['processed', 'shipped'].includes(o.status);

export const canPay = (o, view) => view === 'buyer' && isOngoing(o) && needsPayment(o);
export const canCheckPayment = (o, view) => view === 'seller' && isOngoing(o) && o.payment_status === 'submitted';

const REASON = 'Alasan';
const COMPLETE = { action: 'complete', label: 'Barang sudah diterima', confirm: 'Pastikan barang sudah kamu cek dan terima. Setelah ini pesanan selesai dan tidak bisa dibatalkan.' };
const DISPUTE = { action: 'dispute', label: 'Laporkan masalah', danger: true, reason: 'Apa masalahnya?', confirm: 'Admin akan memeriksa dan memutuskan pesanan ini. Coba bicarakan dulu lewat chat jika masih bisa diselesaikan berdua.' };
const CANCEL = { action: 'cancel', label: 'Batalkan pesanan', danger: true, reason: REASON };
const REJECT = { action: 'reject', label: 'Batalkan pesanan', danger: true, reason: REASON };

export const getActions = (o, view) => {
  const { status } = o;
  if (view === 'admin') {
    return status === 'disputed' ? [
      { action: 'resolve_cancel', label: 'Batalkan pesanan', danger: true, reason: 'Alasan keputusan', confirm: 'Stok dikembalikan. Jika pembeli sudah membayar, pastikan penjual sudah mengembalikan uangnya.' },
      { action: 'resolve_complete', label: 'Selesaikan pesanan', reason: 'Alasan keputusan', confirm: 'Pesanan dianggap berhasil dan pembeli bisa memberi ulasan.' },
    ] : [];
  }
  if (view === 'buyer') {
    if (status === 'pending') return [CANCEL];
    if (status === 'disputed') return o.disputed_by === o.user_id && isSettled(o) ? [{ ...COMPLETE, label: 'Masalah selesai, barang diterima' }] : [];
    if (!isOngoing(o)) return [];
    const canCancel = ['unpaid', 'rejected'].includes(o.payment_status) && (status === 'processed' || !isDelivery(o));
    return [DISPUTE, ...(canCancel ? [CANCEL] : []), ...(isSettled(o) && (!isCourier(o) || o.courier_delivered_at) ? [COMPLETE] : [])];
  }
  if (status === 'pending') return [{ ...REJECT, label: 'Tolak' }, { action: 'accept', label: 'Terima pesanan' }];
  if (status === 'processed') {
    const canShip = !isCourier(o) && (!isDelivery(o) || isSettled(o));
    return [
      DISPUTE,
      ...(o.payment_status === 'unpaid' ? [REJECT] : []),
      ...(canShip ? [{ action: 'ship', label: isDelivery(o) ? 'Tandai dikirim' : 'Siap COD' }] : []),
    ];
  }
  return status === 'shipped' ? [DISPUTE] : [];
};

export const getHint = (o, view) => {
  const buyer = view === 'buyer';
  if (view === 'admin') return o.status === 'disputed' ? 'Hubungi kedua pihak, cek bukti transfer dan riwayatnya, lalu putuskan.' : null;
  if (o.status === 'pending') {
    return buyer ? 'Menunggu penjual menerima. Batal otomatis jika tidak dijawab dalam 3 hari.'
      : `Terima jika barangnya masih ada${isCourier(o) ? ' dan muat di motor' : ''}. Batal otomatis setelah 3 hari.`;
  }
  if (o.status === 'disputed') return 'Admin sedang memeriksa. Tuliskan kronologi dan simpan bukti chat sampai ada keputusan.';
  if (!isOngoing(o)) return null;
  if (o.payment_status === 'submitted') {
    return buyer ? 'Bukti transfer terkirim. Menunggu penjual mengecek rekeningnya, paling lama 3 hari.'
      : 'Pembeli mengirim bukti transfer. Cek saldo rekeningmu langsung, jangan hanya melihat gambarnya.';
  }
  if (o.payment_status === 'rejected') {
    return buyer ? 'Penjual belum menemukan pembayaranmu. Kirim bukti yang benar, atau laporkan masalah jika kamu yakin sudah membayar.'
      : 'Menunggu pembeli mengirim ulang bukti transfer.';
  }
  if (needsPayment(o) && isDelivery(o)) {
    return buyer ? 'Transfer sesuai total lalu kirim buktinya. Batal otomatis jika belum dibayar dalam 3 hari.' : 'Menunggu pembayaran. Serahkan barang setelah uangnya masuk.';
  }
  if (isCourier(o)) {
    if (o.courier_delivered_at) return buyer ? 'Barang sudah sampai. Cek lalu konfirmasi. Selesai otomatis 2 hari setelah sampai.' : 'Barang sudah sampai. Menunggu pembeli mengonfirmasi, paling lama 2 hari.';
    if (o.status === 'shipped') return buyer ? 'Kurir sedang mengantar barangmu. Siapkan uang ongkirnya.' : 'Barang sudah dibawa kurir.';
    return buyer ? 'Menunggu kurir menjemput barang dari penjual.' : 'Siapkan dan bungkus barangnya. Kurir akan menghubungimu untuk menjemput.';
  }
  if (o.status === 'processed') {
    if (isDelivery(o)) return buyer ? 'Penjual sedang menyiapkan barangmu.' : 'Siapkan barang, lalu tandai dikirim saat berangkat.';
    return buyer ? 'Atur waktu ketemuan dengan penjual lewat chat.' : 'Atur waktu ketemuan dengan pembeli, lalu tekan "Siap COD".';
  }
  if (needsPayment(o)) return buyer ? 'Cek barangnya saat ketemu, baru transfer dan kirim buktinya di sini.' : 'Minta pembeli transfer dan mengirim buktinya saat ketemu.';
  return buyer ? 'Cek barangnya dulu, lalu konfirmasi. Selesai otomatis 7 hari setelah dikirim.' : 'Menunggu pembeli mengonfirmasi. Selesai otomatis setelah 7 hari.';
};

export const EVENTS = {
  created: 'Pesanan dibuat',
  accept: 'Pesanan diterima penjual',
  reject: 'Pesanan dibatalkan penjual',
  cancel: 'Pesanan dibatalkan pembeli',
  pay: 'Pembeli mengirim bukti transfer',
  confirm_payment: 'Penjual mengonfirmasi pembayaran',
  reject_payment: 'Penjual menolak bukti transfer',
  ship: 'Barang dikirim / siap COD',
  pickup: 'Barang dijemput kurir',
  drop: 'Barang sampai di pembeli',
  courier_fail: 'Pengantaran gagal',
  complete: 'Barang diterima pembeli',
  dispute: 'Dilaporkan bermasalah',
  resolve_cancel: 'Admin membatalkan pesanan',
  resolve_complete: 'Admin menyelesaikan pesanan',
  auto_cancelled: 'Dibatalkan otomatis',
  auto_delivered: 'Selesai otomatis',
  auto_disputed: 'Diteruskan ke admin',
};
