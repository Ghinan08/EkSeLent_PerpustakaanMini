import React, { useState } from 'react';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react';
import apiClient from '../../api/apiClient';

export default function BookChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Halo! Saya Asisten Buku AI. Tanyakan rekomendasi buku, sinopsis, stok tersedia, atau lokasi rak di perpustakaan.',
    },
  ]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiClient.post('/ai/chat', { message: trimmed });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply || 'Maaf, saya belum bisa menjawab pertanyaan tersebut.',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'Gagal menghubungi Asisten AI. Silakan coba lagi.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {isOpen && (
        <div className="mb-3 w-[340px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-[#114B3E] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <div>
                <h3 className="text-sm font-bold leading-tight">Tanya Buku AI</h3>
                <p className="text-[11px] text-emerald-100/80">
                  Asisten Katalog Perpustakaan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup chat AI"
              className="p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 h-72 overflow-y-auto space-y-2.5 bg-[#f8faf9]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#114B3E] text-white rounded-br-none'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-bl-none shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-xl text-xs bg-white text-slate-500 border border-slate-200 rounded-bl-none">
                  Sedang mencari info buku...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="p-2.5 bg-white border-t border-slate-100 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya buku atau rekomendasi..."
              className="flex-1 text-xs px-3 py-2 rounded-lg bg-slate-100 border-0 focus:ring-2 focus:ring-[#114B3E] outline-none text-slate-800"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-lg bg-[#114B3E] hover:bg-[#0c382e] text-white disabled:opacity-40 transition-colors"
              aria-label="Kirim pertanyaan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 bg-[#114B3E] hover:bg-[#0c382e] text-white text-xs font-semibold px-4 py-3 rounded-full shadow-lg transition-all active:scale-95"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Tanya Buku AI</span>
      </button>
    </div>
  );
}
