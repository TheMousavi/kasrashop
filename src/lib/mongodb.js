import mongoose from "mongoose";

// گرفتن آدرس از فایل .env.local
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable inside .env.local"
  );
}

/**
 * متغیرهای گلوبال در محیط توسعه (Development) بین رفرش‌های سایت حفظ می‌شوند.
 * با این روش از ساخت کانکشن‌های تکراری جلوگیری می‌کنیم.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export const connectToDatabase = async () => {
  // اگر از قبل متصل هستیم، همان اتصال را برگردان
  if (cached.conn) {
    return cached.conn;
  }

  // اگر کانکشنی در حال ساخت است، منتظر بمان
  if (!cached.promise) {
    const opts = {
      bufferCommands: false, // پیشنهاد شده برای محیط‌های Serverless
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log("🚀 Successfully connected to MongoDB!");
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error("❌ Error connecting to MongoDB:", e);
    throw e;
  }

  return cached.conn;
};