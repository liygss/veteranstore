import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const JualBarang = () => {
  const navigate = useNavigate();
  const { currentUser, addProduct, showToast } = useApp();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '1',
    category: '',
    condition: 'Baik',
    size: '',
    images: [],
  });

  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const MAX_IMAGE_DIM = 1280;
  const IMAGE_QUALITY = 0.72;

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
            const scale = Math.min(MAX_IMAGE_DIM / width, MAX_IMAGE_DIM / height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', IMAGE_QUALITY));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const processFiles = (files) => {
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      showToast('Upload file gambar (JPG/PNG) ya!');
      return;
    }
    if (formData.images.length + imageFiles.length > 5) {
      showToast('Maksimal 5 foto aja ya!');
      return;
    }

    imageFiles.forEach(file => {
      compressImage(file)
        .then(preview => {
          setFormData(prev => ({
            ...prev,
            images: [...prev.images, { file, preview }]
          }));
        })
        .catch(() => showToast('Gagal memproses gambar'));
    });
  };

  const handleImageUpload = (e) => {
    processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const handleRemoveImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleMoveImage = (index, direction) => {
    const newImages = [...formData.images];
    const target = index + direction;
    if (target < 0 || target >= newImages.length) return;
    [newImages[index], newImages[target]] = [newImages[target], newImages[index]];
    setFormData(prev => ({ ...prev, images: newImages }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      showToast('Silakan login dulu.');
      navigate('/login');
      return;
    }

    if (!formData.name || !formData.category || !formData.description || !formData.price) {
      showToast('Lengkapi semua kolom wajib ya!');
      return;
    }

    if (formData.images.length === 0) {
      showToast('Upload minimal 1 foto barang dulu!');
      return;
    }

    setUploading(true);

    const newProduct = {
      ...formData,
      images: formData.images.map(i => i.preview),
      price: parseInt(formData.price.replace(/[^0-9]/g, '')),
      stock: parseInt(formData.stock, 10) || 1,
      sellerName: currentUser.name,
      sellerId: currentUser.id,
      status: 'active'
    };

    const result = await addProduct(newProduct);
    setUploading(false);

    if (result?.success) {
      showToast('Barang berhasil diunggah! 🎉');
      navigate('/seller');
    }
  };

  const categories = ['Aksesori & Gadget', 'Buku & Alat Tulis', 'Elektronik', 'Fashion', 'Alat Kuliah', 'Perabot Kos'];
  const conditions = ['Baru', 'Baik', 'Bekas', 'Kurang Baik'];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-store text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Login Diperlukan</h2>
          <p className="text-gray-500 mb-8">Silakan login untuk mulai menjual barang.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i> Masuk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-3xl mx-auto px-5 md:px-8">
        <div className="text-center mb-8 md:mb-10 animate-fade-up">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm animate-glow-pulse"
            style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
            <i className="fa-solid fa-store text-white text-lg md:text-xl"></i>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight">Jual Barang</h1>
          <p className="text-gray-400 text-sm mt-1 max-w-md mx-auto">Isi detail barang, upload foto, dan pasang harganya.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 md:p-8 border border-gray-100/80 shadow-soft space-y-6 animate-fade-up relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C, #486C26)' }}></div>

          {/* MULTIPLE IMAGE UPLOAD */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-[0.1em] text-gray-500">Foto Barang *</label>
              <span className="text-[10px] text-gray-300 font-medium">{formData.images.length}/5 foto</span>
            </div>

            {formData.images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 md:gap-3 mb-3">
                {formData.images.map((img, index) => (
                  <div key={index} className="relative group aspect-square rounded-xl overflow-hidden border border-gray-200/60 bg-gray-50">
                    <img src={img.preview} alt={`Foto ${index + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                      {index > 0 && (
                        <button type="button" onClick={() => handleMoveImage(index, -1)}
                          className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center text-gray-600 hover:bg-white transition-all shadow-sm">
                          <i className="fa-solid fa-chevron-left text-[10px]"></i>
                        </button>
                      )}
                      {index < formData.images.length - 1 && (
                        <button type="button" onClick={() => handleMoveImage(index, 1)}
                          className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center text-gray-600 hover:bg-white transition-all shadow-sm">
                          <i className="fa-solid fa-chevron-right text-[10px]"></i>
                        </button>
                      )}
                    </div>
                    <button type="button" onClick={() => handleRemoveImage(index)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 shadow-sm">
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                    <div className="absolute bottom-1.5 left-1.5 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.5), rgba(0,0,0,0.35))' }}>
                      {index + 1}
                    </div>
                  </div>
                ))}
                {formData.images.length < 5 && (
                  <button type="button" onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-gray-200/60 hover:border-primary transition-all flex flex-col items-center justify-center gap-1 bg-gray-50/50 active:scale-[0.97]"
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#486C26'; e.currentTarget.style.background = 'linear-gradient(135deg, rgba(72,108,38,0.04), rgba(201,164,76,0.05))'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.background = ''; }}>
                    <i className="fa-solid fa-plus text-gray-300 text-lg"></i>
                    <span className="text-[10px] text-gray-400 font-medium">Tambah</span>
                  </button>
                )}
              </div>
            )}

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 md:p-8 text-center transition-all cursor-pointer ${
                isDragging ? 'scale-[1.01]' : 'border-gray-200/60 hover:border-gray-300 bg-gray-50/50'
              } ${formData.images.length > 0 ? 'hidden' : ''}`}
              style={isDragging ? { borderColor: '#486C26', background: 'linear-gradient(135deg, rgba(72,108,38,0.04), rgba(201,164,76,0.05))' } : {}}>
              <div className="w-12 h-12 bg-gray-100/80 rounded-xl flex items-center justify-center mx-auto mb-3">
                <i className="fa-solid fa-cloud-arrow-up text-gray-400 text-lg"></i>
              </div>
              <p className="text-sm font-bold text-gray-500">Klik atau tarik foto ke sini</p>
              <p className="text-xs text-gray-400 mt-1">JPG/PNG, max 5MB &bull; Bisa pilih beberapa foto sekaligus</p>
              <p className="text-[10px] text-gray-300 mt-2 font-medium">Rekomendasi: foto dari berbagai sudut biar laku cepat!</p>
            </div>

            <input ref={fileInputRef} id="img-upload" type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Nama Barang *</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Contoh: Buku Pengantar Ekonomi" className="input-field-alt" required />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Kategori *</label>
              <select name="category" value={formData.category} onChange={handleChange} className="input-field-alt" required>
                <option value="">Pilih kategori</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Kondisi *</label>
              <select name="condition" value={formData.condition} onChange={handleChange} className="input-field-alt">
                {conditions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Harga (Rp) *</label>
              <input type="text" name="price" value={formData.price} onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                setFormData({ ...formData, price: val ? parseInt(val).toLocaleString('id-ID') : '' });
              }} placeholder="50.000" className="input-field-alt" required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Stok *</label>
              <input type="number" name="stock" min="1" max="999" value={formData.stock} onChange={handleChange} className="input-field-alt" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Ukuran <span className="text-gray-300 normal-case tracking-normal">(opsional)</span></label>
            <input type="text" name="size" value={formData.size} onChange={handleChange} placeholder="Contoh: M, L, XL, 40, dll" className="input-field-alt" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">Deskripsi *</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows={4} placeholder="Ceritakan kondisi barang, alasan jual, kelengkapan, dll..." className="input-field-alt resize-none" required />
          </div>

          <button type="submit" disabled={uploading}
            className="w-full text-white py-3.5 md:py-4 rounded-2xl font-bold text-sm md:text-base transition-all duration-300 flex items-center justify-center gap-2.5 active:scale-[0.98] disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)', boxShadow: '0 8px 25px -5px rgba(22,33,15,0.5)' }}
            onMouseEnter={e => { if (!uploading) { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.style.boxShadow = '0 12px 35px -5px rgba(72,108,38,0.5), 0 0 20px rgba(201,164,76,0.15)'; }}}
            onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #16210F, #2D4A1A)'; e.currentTarget.style.boxShadow = '0 8px 25px -5px rgba(22,33,15,0.5)'; }}>
            {uploading ? (
              <>
                <i className="fa-solid fa-spinner animate-spin"></i> Mengunggah...
              </>
            ) : (
              <>
                <i className="fa-solid fa-upload"></i> Unggah Barang
              </>
            )}
          </button>

          <p className="text-center text-[10px] text-gray-300 font-medium">Dengan mengunggah, kamu setuju dengan ketentuan Veteran Store.</p>
        </form>
      </div>
    </div>
  );
};

export default JualBarang;
