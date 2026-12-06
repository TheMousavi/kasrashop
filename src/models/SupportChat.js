import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ["USER", "ADMIN", "SYSTEM"],
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      default: "کاربر",
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    pageUrl: {
      type: String,
      trim: true,
      default: "/",
    },
  },
  { timestamps: true }
);

const SupportChatSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    guestSessionId: {
      type: String,
      trim: true,
      index: true,
      default: "",
    },
    customerName: {
      type: String,
      trim: true,
      default: "کاربر مهمان",
    },
    customerContact: {
      type: String,
      trim: true,
      default: "",
    },
    currentPage: {
      type: String,
      trim: true,
      default: "/",
    },
    status: {
      type: String,
      enum: ["OPEN", "ANSWERED", "CLOSED"],
      default: "OPEN",
    },
    unreadByAdmin: {
      type: Number,
      default: 0,
    },
    unreadByUser: {
      type: Number,
      default: 0,
    },
    messages: [MessageSchema],
  },
  { timestamps: true }
);

export default mongoose.models.SupportChat ||
  mongoose.model("SupportChat", SupportChatSchema);