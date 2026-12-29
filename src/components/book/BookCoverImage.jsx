import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { resolveBookCoverUrl } from '../../api/apiClient';

export default function BookCoverImage({
  book,
  className = 'w-11 h-14 rounded-md',
  iconClassName = 'w-5 h-5 text-white/80',
  showTextFallback = false,
}) {
  const coverUrl = resolveBookCoverUrl(book);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverUrl]);

  const coverBg = book?.cover_color || 'bg-[#165B4C]';

  if (coverUrl && !imgFailed) {
    return (
      <div className={`${coverBg} ${className} overflow-hidden relative`}>
        <img
          src={coverUrl}
          alt={`Sampul ${book?.judul || 'Buku'}`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (showTextFallback) {
    return (
      <div
        className={`${coverBg} ${className} relative p-4 flex flex-col justify-between text-white overflow-hidden`}
      >
        <div className="absolute left-3 top-0 bottom-0 w-[2px] bg-white/20" />
        <div className="pl-2">
          <span className="text-[10px] uppercase tracking-wider text-white/70 font-semibold block">
            {book?.kategori}
          </span>
        </div>
        <div className="pl-2 relative z-10">
          <h4 className="font-bold text-base leading-snug line-clamp-2 text-white">
            {book?.judul}
          </h4>
          <p className="text-xs text-white/80 font-medium mt-1 line-clamp-1">
            {book?.penulis}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${coverBg} ${className} flex items-center justify-center border border-black/5`}
    >
      <BookOpen className={iconClassName} />
    </div>
  );
}
