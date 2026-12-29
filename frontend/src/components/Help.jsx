import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const FAQ = [
  ['Siapa yang bisa memakai Veteran Store?', 'Pemilik email mahasiswa UPN "Veteran" Jawa Timur. Melihat barang bisa tanpa akun; membeli, menjual, dan chat perlu masuk.'],
  ['Bagaimana cara membayar?', 'Langsung ke penjual. Tunai: bayar saat ketemu. Transfer: rekening penjual muncul di detail pesanan setelah pesananmu diterima, lalu unggah buktinya di sana. Veteran Store tidak menerima, menyimpan, atau menahan uang siapa pun.'],
  ['Bagaimana barangnya dikirim?', 'Ada tiga pilihan saat checkout. COD: ketemu langsung, tanpa ongkir. Kurir Veteran Store: harga barang ditransfer ke penjual, lalu ongkir sesuai zona dibayar ke kurir saat barang sampai. Diantar penjual: hanya muncul jika penjual bisa mengantar, dan ongkirnya dibayar bersama harga barang.'],
  ['Bagaimana cara menawar harga?', 'Tekan "Tawar harga" di halaman barang. Penjual bisa setuju, menolak, atau membalas dengan harga lain. Harga yang disetujui berlaku 48 jam dan otomatis terpakai saat kamu memesan.'],
  ['Kapan pesanan bisa dibatalkan?', 'Pembeli bisa membatalkan selama belum membayar dan barang belum diantar. Untuk COD, pembeli masih bisa batal saat ketemuan kalau barangnya tidak cocok. Setelah ada pembayaran, pakai "Laporkan masalah".'],
  ['Kenapa pesananku batal sendiri?', 'Penjual punya waktu 3 hari untuk menerima pesanan. Untuk barang yang diantar dengan pembayaran transfer, pembeli punya waktu 3 hari untuk membayar. Lewat dari itu pesanan dibatalkan dan stok kembali.'],
  ['Bagaimana aku tahu ada pesanan atau chat?', 'Buka halaman Notifikasi lalu tekan "Nyalakan". Kabar pesanan, tawaran, dan chat akan muncul di HP atau laptop walau website ditutup. Kabar pesanan juga dikirim ke email pembeli dan penjual. Di iPhone, tambahkan dulu website ini ke Layar Utama, lalu buka dari sana. Kalau sudah menyala tapi tidak muncul, pastikan notifikasi untuk browsermu diizinkan di pengaturan HP atau Windows.'],
  ['Kapan pesanan dianggap selesai?', 'Saat pembeli menekan "Barang sudah diterima", atau otomatis 7 hari setelah penjual menandai barang dikirim. Jika memakai kurir, otomatis 2 hari setelah barang sampai.'],
  ['Bagaimana kalau barangnya tidak sesuai?', 'Cek barang sebelum membayar, dan jangan konfirmasi jika tidak sesuai. Bicarakan dengan penjual lewat chat. Jika buntu, tekan "Laporkan masalah" di pesanannya: pesanan tidak akan selesai otomatis sampai admin memutuskan. Admin tidak memegang uangnya, jadi pengembalian tetap dilakukan penjual.'],
];

const Help = () => {
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);

  return (
    <div className="page max-w-3xl">
      <h1 className="page-title">Bantuan</h1>
      <section className="card p-5 md:p-6 mt-5">
        <h2 className="section-title">Tips transaksi aman</h2>
        <ul className="list-disc pl-5 mt-3 space-y-2 text-sm">
          <li>Ketemuan di tempat ramai di area kampus, pada jam kuliah.</li>
          <li>Cek barang sampai yakin sebelum membayar. Coba nyalakan jika barang elektronik.</li>
          <li>Jangan transfer uang muka ke penjual yang belum pernah kamu temui.</li>
          <li>Lihat ulasan dan jumlah pesanan selesai di halaman toko penjual.</li>
          <li>Jangan pernah membagikan password atau kode OTP ke siapa pun.</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="section-title mb-3">Pertanyaan umum</h2>
        <div className="card divide-y divide-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="px-5 py-4 text-sm"><summary className="font-semibold">{q}</summary><p className="mt-2 text-muted">{a}</p></details>
          ))}
        </div>
      </section>

      <section id="ketentuan" className="mt-8 scroll-mt-32">
        <h2 className="section-title mb-3">Ketentuan &amp; privasi</h2>
        <div className="card p-5 md:p-6 text-sm space-y-3">
          <p>Veteran Store mempertemukan penjual dan pembeli. Transaksi terjadi langsung antara keduanya, dan masing-masing bertanggung jawab atas barang serta pembayarannya.</p>
          <p>Dilarang menjual barang ilegal, hasil curian, palsu, senjata, obat-obatan, minuman keras, rokok, serta jasa joki tugas atau ujian. Admin dapat menghapus barang dan menonaktifkan akun yang melanggar.</p>
          <p>Data yang disimpan: nama, email, nomor WhatsApp, foto profil, barang yang dijual, rekening dan alamat jemput yang kamu isi, pesanan, bukti transfer, foto serah terima kurir, ulasan, dan isi chat. Nama, foto, fakultas, dan ulasan terlihat publik. Nomor WhatsApp hanya terlihat oleh orang yang bertransaksi denganmu. Rekeningmu hanya terlihat oleh pembeli yang pesanannya kamu terima, dan bukti transfer hanya oleh pembeli, penjual, serta admin. Alamat jemput hanya terlihat oleh kurir. Email hanya terlihat oleh admin.</p>
          <p>Email pesanan dikirim lewat penyedia email, dan notifikasi HP atau laptop lewat layanan notifikasi milik browsermu (misalnya Google, Apple, atau Mozilla). Isi notifikasi terenkripsi sampai ke perangkatmu.</p>
        </div>
      </section>
    </div>
  );
};

export default Help;
