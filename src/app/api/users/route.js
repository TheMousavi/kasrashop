import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Order from "@/models/Order";

// دریافت لیست تمام کاربران فروشگاه (فقط مدیر)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "شما مجوز دسترسی به لیست کاربران را ندارید." },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const [users, orderCounts] = await Promise.all([
      User.find({}).select("-password").sort({ createdAt: -1 }).lean(),
      Order.aggregate([
        { $group: { _id: "$user", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = {};
    orderCounts.forEach((item) => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    const formattedUsers = users.map((u) => ({
      ...u,
      _id: u._id.toString(),
      orderCount: countMap[u._id.toString()] || 0,
    }));

    return NextResponse.json({ users: formattedUsers }, { status: 200 });
  } catch (error) {
    console.error("Get Users Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت لیست کاربران از دیتابیس." },
      { status: 500 }
    );
  }
}