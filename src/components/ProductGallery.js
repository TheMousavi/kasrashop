"use client";

import { useState } from "react";

export default function ProductGallery({ images = [], title }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="aspect-square bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 text-sm">
        تصویری برای این محصول ثبت نشده است
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* تصویر بزرگ اصلی */}
      <div className="aspect-square bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <img
          src={images[selectedIndex]}
          alt={title}
          className="w-full h-full object-contain p-2"
        />
      </div>

      {/* تصاویر کوچک (Thumbnails) */}
      {images.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`w-16 h-16 rounded-xl border-2 overflow-hidden shrink-0 cursor-pointer transition ${
                selectedIndex === idx
                  ? "border-blue-600"
                  : "border-gray-200 opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={img}
                alt={`${title} - ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}