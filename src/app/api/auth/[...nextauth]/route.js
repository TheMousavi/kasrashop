import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export const authOptions = {
  session: {
    strategy: "jwt",
    maxAge: 2 * 60 * 60, // انقضای نشست پس از ۲ ساعت (به ثانیه)
    updateAge: 15 * 60,  // تمدید خودکار نشست در صورت فعالیت هر ۱۵ دقیقه
  },
  jwt: {
    maxAge: 2 * 60 * 60, // هم‌تراز با زمان انقضای session
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("ایمیل و رمز عبور را وارد کنید");
        }

        await connectToDatabase();

        const user = await User.findOne({
          email: credentials.email.toLowerCase().trim(),
        });

        if (!user) {
          throw new Error("کاربری با این ایمیل یافت نشد");
        }

        if (user.isBlocked) {
          throw new Error("حساب کاربری شما مسدود شده است. با پشتیبانی تماس بگیرید.");
        }

        const isPasswordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordMatch) {
          throw new Error("رمز عبور اشتباه است");
        }

        user.lastLogin = new Date();
        await user.save();

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          isBlocked: Boolean(user.isBlocked),
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.isBlocked = Boolean(user.isBlocked);
      }

      if (token?.id) {
        await connectToDatabase();
        const dbUser = await User.findById(token.id).select(
          "name role isBlocked"
        );
        if (dbUser) {
          token.name = dbUser.name;
          token.role = dbUser.role;
          token.isBlocked = Boolean(dbUser.isBlocked);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        session.user.id = token.id;
        session.user.name = token.name;
        session.user.role = token.role;
        session.user.isBlocked = Boolean(token.isBlocked);
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
};

const handler = NextAuth(authOptions);

export async function GET(req, context) {
  const params = await context.params;
  return handler(req, { params });
}

export async function POST(req, context) {
  const params = await context.params;
  return handler(req, { params });
}