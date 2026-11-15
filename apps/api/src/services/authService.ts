import bcrypt from "bcryptjs";
import type { LoginInput, RegisterInput } from "@nusajejak/shared";
import { conflict, unauthorized } from "../lib/errors.js";
import type { Db } from "../lib/prisma.js";
import { toUserDTO } from "../contexts/culture/mappers.js";

const BCRYPT_ROUNDS = 12;
// hash palsu agar waktu respons login tidak membocorkan keberadaan email
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

export class AuthService {
  constructor(private db: Db) {}

  async register(input: RegisterInput) {
    const exists = await this.db.user.findUnique({ where: { email: input.email } });
    if (exists) throw conflict("Email sudah terdaftar");
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.db.user.create({
      data: { email: input.email, name: input.name, passwordHash, role: input.role },
    });
    return toUserDTO(user);
  }

  async login(input: LoginInput) {
    const user = await this.db.user.findUnique({ where: { email: input.email } });
    const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw unauthorized("Email atau kata sandi salah");
    return toUserDTO(user);
  }
}
