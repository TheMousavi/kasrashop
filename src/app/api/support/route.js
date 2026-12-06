import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import SupportChat from "@/models/SupportChat";
import User from "@/models/User";

export const dynamic = "force-dynamic";

async function resolveCurrentUser(session) {
  if (!session?.user) return null;
  const conditions = [];
  if (session.user.id && mongoose.Types.ObjectId.isValid(session.user.id)) {
    conditions.push({ _id: new mongoose.Types.ObjectId(session.user.id) });
  }
  if (session.user.email) {
    conditions.push({ email: String(session.user.email).toLowerCase().trim() });
  }
  if (session.user.phone) {
    conditions.push({ phone: String(session.user.phone).trim() });
  }
  if (conditions.length === 0) return null;
  return User.findOne({ $or: conditions }).lean();
}

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");
    const guestId = searchParams.get("guestId") || "";
    const markRead = searchParams.get("markRead") === "true";

    await connectToDatabase();
    const dbUser = await resolveCurrentUser(session);

    // حالت پنل مدیریت: دریافت تمام گفتگوهای کاربران
    if (mode === "admin") {
      if (dbUser?.role !== "ADMIN" && session?.user?.role !== "ADMIN") {
        return NextResponse.json({ message: "دسترسی غیرمجاز" }, { status: 403 });
      }

      const chats = await SupportChat.find({})
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean();

      return NextResponse.json({
        chats: JSON.parse(JSON.stringify(chats)),
      });
    }

    // حالت کاربر: یافتن گفتگوی فعال کاربر لاگین‌شده یا مهمان
    const query = dbUser
      ? { user: dbUser._id }
      : guestId
      ? { guestSessionId: guestId }
      : null;

    if (!query) {
      return NextResponse.json({ chat: null });
    }

    const chat = await SupportChat.findOne(query).sort({ updatedAt: -1 });
    if (!chat) {
      return NextResponse.json({ chat: null });
    }

    if (markRead && chat.unreadByUser > 0) {
      chat.unreadByUser = 0;
      await chat.save();
    }

    return NextResponse.json({
      chat: JSON.parse(JSON.stringify(chat)),
    });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات پشتیبانی" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json();

    const text = String(body.text || "").trim();
    const pageUrl = String(body.pageUrl || "/").trim();
    const guestId = String(body.guestId || "").trim();
    const customerNameInput = String(body.customerName || "").trim();
    const customerContactInput = String(body.customerContact || "").trim();

    if (!text) {
      return NextResponse.json(
        { message: "متن پیام نمی‌تواند خالی باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const dbUser = await resolveCurrentUser(session);

    if (!dbUser && !guestId) {
      return NextResponse.json(
        { message: "شناسه نشست گفتگو نامعتبر است." },
        { status: 400 }
      );
    }

    const query = dbUser ? { user: dbUser._id } : { guestSessionId: guestId };
    let chat = await SupportChat.findOne(query).sort({ updatedAt: -1 });

    const senderDisplayName =
      dbUser?.name ||
      customerNameInput ||
      chat?.customerName ||
      "کاربر مهمان";

    const contactDisplay =
      dbUser?.phone ||
      dbUser?.email ||
      customerContactInput ||
      chat?.customerContact ||
      "";

    const newMessage = {
      sender: "USER",
      senderName: senderDisplayName,
      text,
      pageUrl,
    };

    if (!chat) {
      chat = await SupportChat.create({
        user: dbUser ? dbUser._id : null,
        guestSessionId: dbUser ? "" : guestId,
        customerName: senderDisplayName,
        customerContact: contactDisplay,
        currentPage: pageUrl,
        status: "OPEN",
        unreadByAdmin: 1,
        unreadByUser: 0,
        messages: [
          {
            sender: "SYSTEM",
            senderName: "پشتیبانی KasraShop",
            text: "سلام! پیام شما دریافت شد. کارشناسان پشتیبانی به زودی پاسخگوی شما خواهند بود.",
            pageUrl,
          },
          newMessage,
        ],
      });
    } else {
      if (customerNameInput && !dbUser) chat.customerName = customerNameInput;
      if (customerContactInput && !dbUser) chat.customerContact = customerContactInput;
      chat.currentPage = pageUrl;
      chat.status = "OPEN";
      chat.unreadByAdmin = (chat.unreadByAdmin || 0) + 1;
      chat.messages.push(newMessage);
      await chat.save();
    }

    return NextResponse.json({
      chat: JSON.parse(JSON.stringify(chat)),
    });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در ارسال پیام به پشتیبانی" },
      { status: 500 }
    );
  }
}