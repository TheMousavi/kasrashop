"use client";

import { useWishlist } from "@/context/WishlistContext";

export default function WishlistButton({ productId, variant = "icon" }) {
  const { isWishlisted, toggleWishlist, togglingId } = useWishlist();
  const active = isWishlisted(productId);
  const isBusy = togglingId === productId;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(productId);
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={isBusy}
        className={`px-4 py-3.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2 ${
          active
            ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
        }`}
      >
        <span className="text-base leading-none">{active ? "♥" : "♡"}</span>
        <span>{active ? "موجود در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isBusy}
      title={active ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      className={`w-9 h-9 rounded-full shadow-sm border flex items-center justify-center text-lg transition cursor-pointer ${
        active
          ? "bg-red-50 border-red-200 text-red-500"
          : "bg-white/90 border-gray-200 text-gray-500 hover:text-red-500"
      }`}
    >
      {active ? "♥" : "♡"}
    </button>
  );
}