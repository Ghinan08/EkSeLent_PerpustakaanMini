import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import apiClient, { clearToken, getToken, setToken } from './api/apiClient';

import UserLayout from './pages/user/UserLayout';
import Beranda from './pages/user/Beranda';
import Katalog from './pages/user/Katalog';
import DetailBuku from './pages/user/DetailBuku';
import Peminjaman from './pages/user/Peminjaman';
import Riwayat from './pages/user/Riwayat';
import Event from './pages/user/Event';
import Onboarding from './pages/user/Onboarding';
import GantiPreferensi from './pages/user/GantiPreferensi';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import KelolaBuku from './pages/admin/KelolaBuku';
import FormBuku from './pages/admin/FormBuku';
import KelolaPinjam from './pages/admin/KelolaPinjam';
import KelolaEvent from './pages/admin/KelolaEvent';
import KelolaUser from './pages/admin/KelolaUser';

export default function App() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [events, setEvents] = useState([]);

  async function fetchPublicData() {
    try {
      const [booksRes, eventsRes, reviewsRes] = await Promise.all([
        apiClient.get('/books?limit=100'),
        apiClient.get('/events?limit=100'),
        apiClient.get('/reviews'),
      ]);
      setBooks(Array.isArray(booksRes) ? booksRes : booksRes?.data || []);
      setEvents(Array.isArray(eventsRes) ? eventsRes : eventsRes?.data || []);
      setReviews(Array.isArray(reviewsRes) ? reviewsRes : reviewsRes?.data || []);
    } catch (err) {
      console.error('Gagal memuat data publik:', err);
    }
  }

  async function fetchProtectedData(user) {
    if (!user) return;
    try {
      const loansRes = await apiClient.get('/loans?limit=100');
      setLoans(Array.isArray(loansRes) ? loansRes : loansRes?.data || []);

      if (user.role === 'admin') {
        const usersRes = await apiClient.get('/users?limit=100');
        setUsers(Array.isArray(usersRes) ? usersRes : usersRes?.data || []);
      }
    } catch (err) {
      console.error('Gagal memuat data pengguna:', err);
    }
  }

  useEffect(() => {
    async function initApp() {
      await fetchPublicData();
      const token = getToken();
      if (token) {
        try {
          const profile = await apiClient.get('/auth/profile');
          setCurrentUser(profile);
          await fetchProtectedData(profile);
        } catch {
          clearToken();
          setCurrentUser(null);
        }
      }
      setAuthChecked(true);
    }
    initApp();
  }, []);

  const activeLoanStatuses = [
    'Menunggu Persetujuan',
    'Sedang Dipinjam',
    'Terlambat',
    'Menunggu Pengembalian'
  ];

  const borrowedBookIds = currentUser
    ? loans
        .filter(
          (l) =>
            l.user_id === currentUser.id && activeLoanStatuses.includes(l.status)
        )
        .map((l) => l.book_id)
    : [];

  const activeLoanCount = borrowedBookIds.length;

  async function handleLogin(email, password) {
    const res = await apiClient.post('/auth/login', { email, password });
    setToken(res.access_token);
    setCurrentUser(res.user);
    await Promise.all([fetchPublicData(), fetchProtectedData(res.user)]);
    return res.user;
  }

  async function handleRegister(payload) {
    const res = await apiClient.post('/auth/register', payload);
    setToken(res.access_token);
    setCurrentUser(res.user);
    await Promise.all([fetchPublicData(), fetchProtectedData(res.user)]);
    return res.user;
  }

  function handleLogout() {
    clearToken();
    setCurrentUser(null);
    setLoans([]);
    setUsers([]);
  }

  async function handleUpdatePreferences(genres) {
    if (!currentUser) return;
    try {
      const updated = await apiClient.patch('/users/preferences', { genres });
      setCurrentUser(updated);
    } catch (err) {
      alert(err.message || 'Gagal memperbarui preferensi.');
    }
  }

  async function handleUpdateProfile(payload) {
    const updated = await apiClient.patch('/users/profile', payload);
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    return updated;
  }

  async function handleChangeUserRole(userId, newRole) {
    try {
      const updated = await apiClient.patch(`/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      if (currentUser && currentUser.id === userId) {
        setCurrentUser((prev) => ({ ...prev, role: updated.role }));
      }
    } catch (err) {
      alert(err.message || 'Gagal mengubah role pengguna.');
    }
  }

  async function handleBorrowBook(book) {
    if (!currentUser) {
      alert('Silakan masuk ke akun terlebih dahulu untuk meminjam buku.');
      navigate('/login');
      return;
    }

    if (borrowedBookIds.some((bid) => String(bid) === String(book.id))) {
      alert(
        `Anda sedang meminjam buku "${book.judul}". Maksimal 1 peminjaman untuk judul buku yang sama. Anda tetap dapat meminjam judul buku lain yang tersedia!`
      );
      return;
    }

    if (book.stok_tersedia <= 0) {
      alert('Maaf, stok buku ini sedang habis dipinjam anggota lain.');
      return;
    }

    try {
      const newLoan = await apiClient.post('/loans', { book_id: book.id });
      setLoans((prev) => [newLoan, ...prev]);
      setBooks((prev) =>
        prev.map((b) =>
          b.id === book.id
            ? {
                ...b,
                stok_tersedia: Math.max(0, b.stok_tersedia - 1),
                status: b.stok_tersedia - 1 <= 0 ? 'Habis' : 'Tersedia'
              }
            : b
        )
      );
      alert(
        `Permohonan peminjaman "${book.judul}" berhasil diajukan! Silakan datang ke perpustakaan setelah admin menyetujui permohonan Anda.`
      );
      navigate('/peminjaman');
    } catch (err) {
      alert(err.message || 'Gagal mengajukan peminjaman buku.');
    }
  }

  async function handleRequestReturn(loanId) {
    try {
      const updated = await apiClient.patch(`/loans/${loanId}/request-return`);
      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status: updated.status } : l))
      );
    } catch (err) {
      alert(err.message || 'Gagal mengajukan pengembalian buku.');
    }
  }

  async function handleExtendLoan(loanId) {
    try {
      const updated = await apiClient.patch(`/loans/${loanId}/extend`);
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId
            ? {
                ...l,
                batas_kembali: updated.batas_kembali,
                sudahDiperpanjang: updated.sudahDiperpanjang
              }
            : l
        )
      );
    } catch (err) {
      alert(err.message || 'Gagal memperpanjang peminjaman.');
    }
  }

  async function handleAddReview(newReview) {
    try {
      const created = await apiClient.post('/reviews', {
        book_id: newReview.book_id,
        peminjaman_id: newReview.peminjaman_id,
        rating: newReview.rating,
        komentar: newReview.komentar,
      });
      setReviews((prev) => [created, ...prev]);
      await fetchPublicData();
      alert('Terima kasih! Ulasan buku Anda telah berhasil disimpan.');
    } catch (err) {
      alert(err.message || 'Gagal menyimpan ulasan.');
    }
  }

  async function handleApproveLoan(loanId) {
    try {
      const updated = await apiClient.patch(`/loans/${loanId}/approve`);
      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status: updated.status } : l))
      );
    } catch (err) {
      alert(err.message || 'Gagal menyetujui peminjaman.');
    }
  }

  async function handleRejectLoan(loanId) {
    try {
      const updated = await apiClient.patch(`/loans/${loanId}/reject`);
      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status: updated.status } : l))
      );
      await fetchPublicData();
    } catch (err) {
      alert(err.message || 'Gagal menolak peminjaman.');
    }
  }

  async function handleConfirmReturn(loanId) {
    try {
      const updated = await apiClient.patch(`/loans/${loanId}/return`);
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId
            ? { ...l, status: updated.status, tgl_kembali: updated.tgl_kembali }
            : l
        )
      );
      await fetchPublicData();
    } catch (err) {
      alert(err.message || 'Gagal mengonfirmasi pengembalian.');
    }
  }

  async function handlePayFine(loanId) {
    try {
      await apiClient.patch(`/loans/${loanId}/pay-fine`);
      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, denda: 0 } : l))
      );
    } catch (err) {
      alert(err.message || 'Gagal melunasi denda.');
    }
  }

  async function handleSaveBook(bookData, isEdit, coverOptions = {}) {
    try {
      const formData = new FormData();
      formData.append('kode', String(bookData.kode ?? '').trim());
      formData.append('judul', String(bookData.judul ?? '').trim());
      formData.append('penulis', String(bookData.penulis ?? '').trim());
      formData.append('tahun', String(Number(bookData.tahun)));
      formData.append('kategori', String(bookData.kategori ?? '').trim());
      formData.append('rak', String(bookData.rak ?? '').trim());
      formData.append('stok_total', String(Number(bookData.stok_total)));
      formData.append('stok_tersedia', String(Number(bookData.stok_tersedia)));
      formData.append('cover_color', String(bookData.cover_color || 'bg-[#135C4C]'));
      formData.append('halaman', String(Number(bookData.halaman || 300)));
      formData.append('bahasa', String(bookData.bahasa || 'Indonesia'));
      formData.append('rating', String(Number(bookData.rating || 0)));
      formData.append('status', String(bookData.status || 'Tersedia'));
      formData.append('sinopsis', String(bookData.sinopsis ?? '').trim());

      if (coverOptions.coverFile) {
        formData.append('cover', coverOptions.coverFile);
      } else if (isEdit && coverOptions.removeCover) {
        formData.append('remove_cover', 'true');
      }

      if (isEdit) {
        const updated = await apiClient.patch(`/books/${bookData.id}`, formData);
        setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      } else {
        const created = await apiClient.post('/books', formData);
        setBooks((prev) => [created, ...prev]);
      }
      return true;
    } catch (err) {
      alert(err.message || 'Gagal menyimpan data buku.');
      return false;
    }
  }

  async function handleUploadBookCover(bookId, file) {
    try {
      const formData = new FormData();
      formData.append('cover', file);
      const updated = await apiClient.post(`/books/${bookId}/cover`, formData);
      setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      return true;
    } catch (err) {
      alert(err.message || 'Gagal mengunggah foto sampul buku.');
      return false;
    }
  }

  async function handleDeleteBook(bookId) {
    try {
      await apiClient.delete(`/books/${bookId}`);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
    } catch (err) {
      alert(err.message || 'Gagal menghapus buku.');
    }
  }

  async function handleSaveEvent(eventData, isEdit) {
    try {
      const payload = {
        kode: eventData.kode,
        judul: eventData.judul,
        pembicara: eventData.pembicara,
        tanggal: eventData.tanggal,
        waktu: eventData.waktu,
        lokasi: eventData.lokasi,
        kategori: eventData.kategori,
        kuota: Number(eventData.kuota),
        status: eventData.status,
        deskripsi: eventData.deskripsi,
        deskripsiSingkat: eventData.deskripsiSingkat,
        cover_color: eventData.cover_color,
      };
      if (isEdit) {
        const updated = await apiClient.patch(`/events/${eventData.id}`, payload);
        setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      } else {
        const created = await apiClient.post('/events', payload);
        setEvents((prev) => [created, ...prev]);
      }
    } catch (err) {
      alert(err.message || 'Gagal menyimpan event.');
    }
  }

  async function handleDeleteEvent(eventId) {
    try {
      await apiClient.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (err) {
      alert(err.message || 'Gagal menghapus event.');
    }
  }

  async function handleRegisterEvent(eventId) {
    if (!currentUser) return false;
    try {
      const updated = await apiClient.post(`/events/${eventId}/register`, {});
      setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      return true;
    } catch (err) {
      alert(err.message || 'Gagal mendaftar event.');
      return false;
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8faf9] text-slate-600 text-sm font-medium">
        Memuat aplikasi Perpustakaan Mini...
      </div>
    );
  }

  const isAuth = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuth ? (
            <Navigate to={isAdmin ? '/admin/dashboard' : '/'} replace />
          ) : (
            <Login onLogin={handleLogin} />
          )
        }
      />
      <Route
        path="/register"
        element={
          isAuth ? (
            <Navigate to={isAdmin ? '/admin/dashboard' : '/'} replace />
          ) : (
            <Register onRegister={handleRegister} />
          )
        }
      />

      <Route
        path="/onboarding"
        element={
          !isAuth ? (
            <Navigate to="/login" replace />
          ) : isAdmin ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Onboarding
              currentUser={currentUser}
              onUpdatePreferences={handleUpdatePreferences}
            />
          )
        }
      />

      <Route
        element={
          !isAuth ? (
            <Navigate to="/login" replace />
          ) : isAdmin ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <UserLayout
              currentUser={currentUser}
              onLogout={handleLogout}
              onUpdateProfile={handleUpdateProfile}
              activeLoanCount={activeLoanCount}
            />
          )
        }
      >
        <Route
          path="/"
          element={
            <Beranda
              currentUser={currentUser}
              books={books}
              loans={loans}
              events={events}
              borrowedBookIds={borrowedBookIds}
              onBorrowBook={handleBorrowBook}
            />
          }
        />
        <Route
          path="/katalog"
          element={
            <Katalog
              books={books}
              borrowedBookIds={borrowedBookIds}
              onBorrowBook={handleBorrowBook}
            />
          }
        />
        <Route
          path="/buku/:id"
          element={
            <DetailBuku
              books={books}
              loans={loans}
              reviews={reviews}
              users={users}
              currentUser={currentUser}
              borrowedBookIds={borrowedBookIds}
              onBorrowBook={handleBorrowBook}
            />
          }
        />
        <Route
          path="/peminjaman"
          element={
            <Peminjaman
              currentUser={currentUser}
              loans={loans}
              books={books}
              onRequestReturn={handleRequestReturn}
              onExtendLoan={handleExtendLoan}
            />
          }
        />
        <Route
          path="/riwayat"
          element={
            <Riwayat
              currentUser={currentUser}
              loans={loans}
              books={books}
              reviews={reviews}
              onAddReview={handleAddReview}
            />
          }
        />
        <Route
          path="/event"
          element={
            <Event
              events={events}
              onRegisterEvent={handleRegisterEvent}
              currentUser={currentUser}
            />
          }
        />
        <Route
          path="/preferensi"
          element={
            <GantiPreferensi
              currentUser={currentUser}
              onUpdatePreferences={handleUpdatePreferences}
            />
          }
        />
      </Route>

      <Route
        path="/admin"
        element={
          !isAuth ? (
            <Navigate to="/login" replace />
          ) : !isAdmin ? (
            <Navigate to="/" replace />
          ) : (
            <AdminLayout
              currentUser={currentUser}
              onLogout={handleLogout}
              onUpdateProfile={handleUpdateProfile}
            />
          )
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <Dashboard
              books={books}
              loans={loans}
              users={users}
              events={events}
            />
          }
        />
        <Route
          path="buku"
          element={
            <KelolaBuku
              books={books}
              onDeleteBook={handleDeleteBook}
              onUploadCover={handleUploadBookCover}
            />
          }
        />
        <Route
          path="buku/tambah"
          element={
            <FormBuku
              books={books}
              onSaveBook={handleSaveBook}
            />
          }
        />
        <Route
          path="buku/edit/:id"
          element={
            <FormBuku
              books={books}
              onSaveBook={handleSaveBook}
            />
          }
        />
        <Route
          path="peminjaman"
          element={
            <KelolaPinjam
              loans={loans}
              books={books}
              users={users}
              onApproveLoan={handleApproveLoan}
              onRejectLoan={handleRejectLoan}
              onConfirmReturn={handleConfirmReturn}
              onPayFine={handlePayFine}
            />
          }
        />
        <Route
          path="event"
          element={
            <KelolaEvent
              events={events}
              users={users}
              onSaveEvent={handleSaveEvent}
              onDeleteEvent={handleDeleteEvent}
            />
          }
        />
        <Route
          path="pengguna"
          element={
            <KelolaUser
              users={users}
              onChangeRole={handleChangeUserRole}
            />
          }
        />
      </Route>

      <Route
        path="*"
        element={
          !isAuth ? (
            <Navigate to="/login" replace />
          ) : isAdmin ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
    </Routes>
  );
}
