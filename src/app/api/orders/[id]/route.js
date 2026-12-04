import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";

const _userModel = User;

const ALLOWED_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

// تغییر وضعیت سفارش توسط مدیر فروشگاه
export async function PUT(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "شما مجوز تغییر وضعیت سفارش‌ها را ندارید." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const { status } = body;

    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { message: "وضعیت انتخاب‌شده معتبر نیست." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    const previousStatus = order.status;

    // اگر وضعیت تغییری نکرده باشد
    if (previousStatus === status) {
      return NextResponse.json(
        { message: "وضعیت سفارش بدون تغییر باقی ماند.", order },
        { status: 200 }
      );
    }

    // حالت ۱: سفارش فعال بوده و اکنون لغو می‌شود -> بازگشت موجودی به انبار
// حالت ۱: سفارش فعال بوده و اکنون لغو می‌شود -> بازگشت موجودی به انبار و کسر از آمار فروش
    if (previousStatus !== "CANCELLED" && status === "CANCELLED") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: {
            stock: item.quantity,
            soldCount: -item.quantity,
          },
        });
      }
    }

    // حالت ۲: سفارش قبلاً لغو شده بوده و اکنون دوباره فعال می‌شود -> بررسی و کسر مجدد موجودی
// حالت ۲: سفارش قبلاً لغو شده بوده و اکنون دوباره فعال می‌شود -> بررسی و کسر مجدد موجودی
    if (previousStatus === "CANCELLED" && status !== "CANCELLED") {
      for (const item of order.items) {
        const dbProduct = await Product.findById(item.product);
        if (!dbProduct || dbProduct.stock < item.quantity) {
          return NextResponse.json(
            {
              message: `موجودی انبار برای فعال‌سازی مجدد کالای «${item.title}» کافی نیست.`,
            },
            { status: 400 }
          );
        }
      }

for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: {
            stock: -item.quantity,
            soldCount: item.quantity,
          },
        });
      }
    }

    order.status = status;
    await order.save();

    const updatedOrder = await Order.findById(order._id).populate(
      "user",
      "name email phone"
    );

    return NextResponse.json(
      {
        message: `وضعیت سفارش ${order.orderNumber} با موفقیت به‌روزرسانی شد.`,
        order: updatedOrder,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Order Status Error:", error);
    return NextResponse.json(
      { message: "خطا در به‌روزرسانی وضعیت سفارش." },
      { status: 500 }
    );
  }
}