"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { status } = useSession();
  const router = useRouter();
  const [cartItems, setCartItems] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // بارگذاری اولیه از localStorage
  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("cart") || localStorage.getItem("kasrashop_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCartItems(parsed);
        }
      }
    } catch {
      setCartItems([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // پاک‌سازی کامل سبد خرید به محض عدم لاگین یا خروج کاربر
  useEffect(() => {
    if (status === "unauthenticated") {
      setCartItems([]);
      localStorage.removeItem("cart");
      localStorage.removeItem("kasrashop_cart");
    }
  }, [status]);

  // ذخیره‌سازی تغییرات فقط برای کاربر لاگین‌شده
  useEffect(() => {
    if (!isLoaded) return;
    if (status === "authenticated") {
      localStorage.setItem("cart", JSON.stringify(cartItems));
    }
  }, [cartItems, isLoaded, status]);

  const addToCart = (product, quantity = 1) => {
    // جلوگیری از افزودن کالا در صورت لاگین نبودن
    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    const productId = product._id || product.productId || product.id;
    if (!productId) return;

    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => (item._id || item.productId || item.id) === productId
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        const currentQty = updated[existingIndex].quantity || 1;
        const maxStock =
          typeof product.stock === "number" ? product.stock : Infinity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: Math.min(currentQty + quantity, maxStock),
        };
        return updated;
      }

      return [
        ...prev,
        {
          ...product,
          _id: productId,
          quantity,
        },
      ];
    });
  };

  const updateQuantity = (productId, nextQuantity) => {
    if (status !== "authenticated") return;

    if (nextQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) => {
        const id = item._id || item.productId || item.id;
        if (id !== productId) return item;
        const maxStock =
          typeof item.stock === "number" ? item.stock : Infinity;
        return {
          ...item,
          quantity: Math.min(nextQuantity, maxStock),
        };
      })
    );
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => (item._id || item.productId || item.id) !== productId
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem("cart");
    localStorage.removeItem("kasrashop_cart");
  };

  const cartCount =
    status === "authenticated"
      ? cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
      : 0;

  return (
    <CartContext.Provider
      value={{
        cartItems: status === "authenticated" ? cartItems : [],
        cart: status === "authenticated" ? cartItems : [],
        cartCount,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}