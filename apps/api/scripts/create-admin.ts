import dotenv from "dotenv";
import { resolve } from "node:path";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import mongoose from "mongoose";
import * as bcrypt from "bcryptjs";

async function main() {
  dotenv.config({ path: resolve(__dirname, "../../../.env") });
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Hãy cấu hình MONGODB_URI trong tệp .env trước.");
  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DATABASE || "foxlabs",
    ...(process.env.MONGODB_USERNAME
      ? {
          auth: {
            username: process.env.MONGODB_USERNAME,
            password: process.env.MONGODB_PASSWORD ?? "",
          },
          authSource: "admin",
        }
      : {}),
  });
  const rl = readline.createInterface({ input, output });
  try {
    const fullName = (await rl.question("Họ tên admin: ")).trim();
    const username = (await rl.question("Username admin: "))
      .trim()
      .toLowerCase();
    const email = (await rl.question("Email admin: ")).trim().toLowerCase();
    const password = await rl.question("Mật khẩu (ít nhất 10 ký tự): ");
    if (
      !fullName ||
      fullName.length > 160 ||
      !/^[a-z0-9._-]{3,30}$/.test(username) ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      password.length < 10
    )
      throw new Error("Họ tên, username, email hoặc mật khẩu không hợp lệ.");
    const schema = new mongoose.Schema(
      {
        fullName: String,
        username: { type: String, unique: true, lowercase: true },
        email: { type: String, unique: true, lowercase: true },
        passwordHash: String,
        role: String,
      },
      { timestamps: true },
    );
    const UserModel =
      mongoose.models.FoxLabsUser ??
      mongoose.model("FoxLabsUser", schema, "users");
    if (await UserModel.exists({ $or: [{ username }, { email }] }))
      throw new Error("Username hoặc email đã được sử dụng.");
    await UserModel.create({
      fullName,
      username,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "ADMIN",
    });
    output.write("Đã tạo tài khoản admin.\n");
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
