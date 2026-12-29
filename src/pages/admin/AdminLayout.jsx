import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import EditProfileModal from '../../components/ui/EditProfileModal';
import { ShieldCheck, ChevronDown, UserCog, LogOut } from 'lucide-react';

export default function AdminLayout({
  currentUser,
  onLogout,
  onUpdateProfile,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="bg-[#fbfcfc] text-slate-800 font-sans antialiased min-h-screen flex">
      <Sidebar onLogout={onLogout} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-8 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1c5544]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#1c5544]">
              Panel Administrator Perpustakaan
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-3 p-1.5 pr-2.5 rounded-full hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all focus:outline-none"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800 leading-none">
                  {currentUser?.nama || 'Admin Perpus'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Petugas Perpustakaan
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#1c5544] flex items-center justify-center text-white text-xs font-bold shadow-xs">
                {currentUser?.avatarInitials || 'AP'}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-800">
                      {currentUser?.nama || 'Admin Perpus'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {currentUser?.email || ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      setEditProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-slate-500" />
                    <span>Edit Profil</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onLogout) onLogout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Keluar dari Akun</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-x-hidden">
          <Outlet />
        </div>
      </div>

      <EditProfileModal
        isOpen={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        currentUser={currentUser}
        onSaveProfile={onUpdateProfile}
      />
    </div>
  );
}
