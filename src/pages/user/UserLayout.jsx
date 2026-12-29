import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import BookChatWidget from '../../components/ai/BookChatWidget';

export default function UserLayout({
  currentUser,
  onLogout,
  onUpdateProfile,
  activeLoanCount
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8faf9] text-gray-800 antialiased font-sans">
      <Navbar
        currentUser={currentUser}
        onLogout={onLogout}
        onUpdateProfile={onUpdateProfile}
        activeLoanCount={activeLoanCount}
      />
      <main className="flex-grow w-full">
        <Outlet />
      </main>
      <Footer />
      <BookChatWidget />
    </div>
  );
}
