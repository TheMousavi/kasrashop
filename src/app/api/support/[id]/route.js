import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import SupportChat from "@/models/SupportChat";
import User from "@/models/User";

export const dynamic = "force-dynamic";

async function checkIsAdmin(session) {
  if (!session?.user) return false;
  if (session.user.role === "ADMIN") return true;
  await connectToDatabase();
  const user = await User.findOne(
    session.user.id
      ? { _id: session.user.id }
      : { email: session.user.email }
  ).lean();
  return user?.role === "ADMIN";
}

export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(await checkIsAdmin(session))) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "شناسه نامعتبر است" }, { status: 400 });
    }

    await connectToDatabase();
    const chat = await SupportChat.findById(id);
    if (!chat) {
      return NextResponse.json({ message: "گفتگو یافت نشد" }, { status: 404 });
    }

    if (chat.unreadByAdmin > 0) {
      chat.unreadByAdmin = 0;
      await chat.save();
    }

    return NextResponse.json({
      chat: JSON.parse(JSON.stringify(chat)),
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در دریافت جزئیات گفتگو" },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(await checkIsAdmin(session))) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { id } = await params;
    const { text } = await request.json();

    if (!text || !String(text).trim()) {
      return NextResponse.json(
        { message: "متن پاسخ نمی‌تواند خالی باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const chat = await SupportChat.findById(id);
    if (!chat) {
      return NextResponse.json({ message: "گفتگو یافت نشد" }, { status: 404 });
    }

    chat.messages.push({
      sender: "ADMIN",
      senderName: session?.user?.name || "کارشناس پشتیبانی",
      text: String(text).trim(),
      pageUrl: chat.currentPage || "/",
    });

    chat.status = "ANSWERED";
    chat.unreadByAdmin = 0;
    chat.unreadByUser = (chat.unreadByUser || 0) + 1;
    await chat.save();

    return NextResponse.json({
      chat: JSON.parse(JSON.stringify(chat)),
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در ارسال پاسخ" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!(await checkIsAdmin(session))) {
      return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { id } = await params;
    const { status } = await request.json();

    await connectToDatabase();
    const chat = await SupportChat.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    ).lean();

    return NextResponse.json({
      chat: JSON.parse(JSON.stringify(chat)),
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در تغییر وضعیت گفتگو" },
      { status: 500 }
    );
  }
}