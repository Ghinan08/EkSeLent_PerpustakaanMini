import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import dummyData from '../../data/dummyData.json';
import { resolveBookCoverUrl } from '../../api/apiClient';

const { bookCategories } = dummyData;
const categoryOptions = bookCategories.filter((c) => c !== 'Semua Kategori');
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export default function FormBuku({ books = [], onSaveBook }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);
  const fileInputRef = useRef(null);

  const defaultForm = {
    kode: '',
    judul: '',
    penulis: '',
    tahun: new Date().getFullYear(),
    kategori: categoryOptions[0] || 'Sastra & Novel',
    rak: 'Rak A-01',
    bahasa: 'Indonesia',
    stok_total: 4,
    stok_tersedia: 4,
    cover_color: 'bg-[#135C4C]',
    halaman: 300,
    rating: 0,
    sinopsis: '',
    cover_key: null,
    cover_url: null,
  };

  const [formData, setFormData] = useState(defaultForm);
  const [coverFile, setCoverFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      const existing = books.find((b) => String(b.id) === String(id));
      if (existing) {
        setFormData({
          ...defaultForm,
          ...existing,
          stok_total: Number(existing.stok_total),
          stok_tersedia: Number(existing.stok_tersedia),
          tahun: Number(existing.tahun),
          halaman: Number(existing.halaman || 300),
        });
        setRemoveCover(false);
      } else if (books.length > 0) {
        setError('Buku yang ingin diedit tidak ditemukan.');
      }
    } else {
      const nextNum = String(books.length + 1).padStart(2, '0');
      setFormData((prev) => ({ ...prev, kode: `BK-${nextNum}` }));
    }
  }, [id, isEditMode, books]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleChange(e) {
    const { name, value } = e.target;
    const numericFields = ['tahun', 'stok_total', 'stok_tersedia', 'halaman', 'rating'];
    setFormData((prev) => ({
      ...prev,
      [name]: numericFields.includes(name) ? Number(value) : value,
    }));
  }

  function handleFileChange(e) {
    setCoverError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setCoverError('Format foto harus berupa JPEG, PNG, atau WebP.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setCoverError('Ukuran file foto sampul maksimal 2 MB.');
      e.target.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setCoverFile(file);
    setPreviewUrl(objectUrl);
    setRemoveCover(false);
  }

  function handleRemoveCover() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setCoverFile(null);
    setPreviewUrl(null);
    setCoverError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (isEditMode) {
      setRemoveCover(true);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!formData.judul.trim() || !formData.penulis.trim()) {
      setError('Judul buku dan penulis wajib diisi.');
      return;
    }
    if (formData.stok_tersedia > formData.stok_total) {
      setError('Stok tersedia tidak boleh melebihi stok total.');
      return;
    }

    const savedBook = {
      ...formData,
      id: isEditMode ? (isNaN(Number(id)) ? id : Number(id)) : undefined,
      status: formData.stok_tersedia > 0 ? 'Tersedia' : 'Habis',
    };

    if (onSaveBook) {
      setSubmitting(true);
      try {
        const ok = await onSaveBook(savedBook, isEditMode, {
          coverFile,
          removeCover,
        });
        if (ok !== false) {
          navigate('/admin/buku');
        }
      } finally {
        setSubmitting(false);
      }
    }
  }

  const existingServerCoverUrl = !removeCover
    ? resolveBookCoverUrl(formData)
    : null;
  const activePreviewUrl = previewUrl || existingServerCoverUrl;

  const coverOptions = [
    { label: 'Forest Green', value: 'bg-[#135C4C]' },
    { label: 'Dark Teal', value: 'bg-[#1c5544]' },
    { label: 'Slate Gray', value: 'bg-[#354256]' },
    { label: 'Warm Brown', value: 'bg-[#983818]' },
    { label: 'Dark Navy', value: 'bg-[#495468]' },
    { label: 'Deep Sea', value: 'bg-[#146654]' },
  ];

  return (
    <main className="p-8 lg:p-10 max-w-3xl w-full">
      <div className="mb-6">
        <Link
          to="/admin/buku"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#1c5544] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Kelola Buku</span>
        </Link>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEditMode ? 'Edit Data Buku' : 'Formulir Data Buku'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {isEditMode
            ? 'Perbarui informasi dan foto sampul buku yang sudah tersimpan.'
            : 'Masukkan informasi detail dan foto sampul buku untuk dimasukkan ke dalam basis data perpustakaan.'}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Foto Sampul Buku */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Foto Sampul Buku</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                JPG, PNG, atau WebP • Maks. 2 MB (ideal 150–500 KB agar loading cepat &amp; hemat kuota).
              </p>
            </div>
            {!activePreviewUrl && (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Disarankan unggah sampul
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div
              className={`w-28 aspect-[3/4] ${formData.cover_color || 'bg-[#135C4C]'} rounded-xl overflow-hidden border border-slate-200 shrink-0 flex items-center justify-center text-white relative shadow-xs`}
            >
              {activePreviewUrl ? (
                <img
                  src={activePreviewUrl}
                  alt="Preview Sampul Buku"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-2 text-white/80">
                  <ImageIcon className="w-6 h-6 mb-1" />
                  <span className="text-[10px] font-medium leading-tight">
                    Belum ada foto
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-3">
              <label
                htmlFor="cover-upload"
                className="flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-300 hover:border-[#1c5544] rounded-xl p-5 bg-slate-50/70 hover:bg-emerald-50/30 cursor-pointer transition-colors"
              >
                <Upload className="w-6 h-6 text-[#1c5544] mb-1.5" />
                <span className="text-xs font-semibold text-slate-700">
                  {activePreviewUrl ? 'Klik untuk ganti foto sampul' : 'Klik untuk pilih foto sampul'}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  {coverFile ? coverFile.name : 'JPEG, PNG, atau WebP • Maks 2 MB'}
                </span>
                <input
                  ref={fileInputRef}
                  id="cover-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {coverError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{coverError}</span>
                </div>
              )}

              {activePreviewUrl && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Ganti Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <h2 className="text-sm font-bold text-slate-800">Informasi Utama</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="kode">
              Kode Buku <span className="text-rose-500">*</span>
            </label>
            <input
              id="kode"
              name="kode"
              type="text"
              required
              value={formData.kode}
              onChange={handleChange}
              placeholder="Contoh: SN-01"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="judul">
              Judul Buku <span className="text-rose-500">*</span>
            </label>
            <input
              id="judul"
              name="judul"
              type="text"
              required
              value={formData.judul}
              onChange={handleChange}
              placeholder="Contoh: Bumi dan Bintang"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="penulis">
              Penulis <span className="text-rose-500">*</span>
            </label>
            <input
              id="penulis"
              name="penulis"
              type="text"
              required
              value={formData.penulis}
              onChange={handleChange}
              placeholder="Contoh: Raka Pratama"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="stok_total">
                Jumlah Stok <span className="text-rose-500">*</span>
              </label>
              <input
                id="stok_total"
                name="stok_total"
                type="number"
                min={1}
                required
                value={formData.stok_total}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="tahun">
                Tahun Terbit <span className="text-rose-500">*</span>
              </label>
              <input
                id="tahun"
                name="tahun"
                type="number"
                min={1900}
                max={2099}
                required
                value={formData.tahun}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <h2 className="text-sm font-bold text-slate-800">Klasifikasi & Lokasi</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="kategori">
              Kategori Buku <span className="text-rose-500">*</span>
            </label>
            <select
              id="kategori"
              name="kategori"
              value={formData.kategori}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition appearance-none"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="rak">
              Lokasi Rak Fisik <span className="text-rose-500">*</span>
            </label>
            <input
              id="rak"
              name="rak"
              type="text"
              required
              value={formData.rak}
              onChange={handleChange}
              placeholder="Contoh: Rak A-04"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="bahasa">
              Bahasa <span className="text-rose-500">*</span>
            </label>
            <input
              id="bahasa"
              name="bahasa"
              type="text"
              required
              value={formData.bahasa}
              onChange={handleChange}
              placeholder="Contoh: Bahasa Indonesia"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition"
            />
          </div>

          <details className="group">
            <summary className="text-xs text-slate-500 cursor-pointer select-none hover:text-slate-700 font-medium">
              + Pengaturan Lanjutan (Warna Cover, Stok Tersedia, Jumlah Halaman)
            </summary>
            <div className="pt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="cover_color">
                  Warna Sampul Cadangan
                </label>
                <select
                  id="cover_color"
                  name="cover_color"
                  value={formData.cover_color}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] outline-none"
                >
                  {coverOptions.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="stok_tersedia">
                    Stok Tersedia Saat Ini
                  </label>
                  <input
                    id="stok_tersedia"
                    name="stok_tersedia"
                    type="number"
                    min={0}
                    value={formData.stok_tersedia}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="halaman">
                    Jumlah Halaman
                  </label>
                  <input
                    id="halaman"
                    name="halaman"
                    type="number"
                    min={1}
                    value={formData.halaman}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] outline-none"
                  />
                </div>
              </div>
            </div>
          </details>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-sm font-bold text-slate-800 mb-4">Sinopsis / Deskripsi</h2>
          <textarea
            id="sinopsis"
            name="sinopsis"
            rows={5}
            required
            value={formData.sinopsis}
            onChange={handleChange}
            placeholder="Tuliskan ringkasan sinopsis singkat buku ini..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1c5544] focus:ring-1 focus:ring-[#1c5544] focus:bg-white outline-none transition resize-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/buku"
            className="flex-1 py-3 border border-slate-300 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors text-center"
          >
            Batal / Kembali
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-3 bg-[#1c5544] hover:bg-[#154336] disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>
              {submitting
                ? 'Menyimpan...'
                : isEditMode
                  ? 'Simpan Perubahan'
                  : 'Simpan Buku'}
            </span>
          </button>
        </div>
      </form>
    </main>
  );
}
