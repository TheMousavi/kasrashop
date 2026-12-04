"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const { status } = useSession();
  const router = useRouter();
  const [wishlistIds, setWishlistIds] = useState([]);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/user/wishlist")
        .then(async (res) => {
          const text = await res.text();
          return text ? JSON.parse(text) : {};
        })
        .then((data) => {
          if (Array.isArray(data.wishlistIds)) {
            setWishlistIds(data.wishlistIds);
          }
        })
        .catch(() => {});
    } else if (status === "unauthenticated") {
      setWishlistIds([]);
    }
  }, [status]);

  const isWishlisted = (productId) => {
    return wishlistIds.includes(productId);
  };

  const toggleWishlist = async (productId) => {
    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    if (togglingId === productId) return;
    setTogglingId(productId);

    try {
      const res = await fetch("/api/user/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      const text = await res.text();
      const data = text ? JSON.parse(text) : {};

      if (res.ok && Array.isArray(data.wishlistIds)) {
        setWishlistIds(data.wishlistIds);
      }
    } catch (error) {
      console.error("Wishlist Toggle Error:", error);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        isWishlisted,
        toggleWishlist,
        togglingId,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}