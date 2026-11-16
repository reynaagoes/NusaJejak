"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, registerSchema, type UserDTO } from "@nusajejak/shared";
import { ApiError, api, errorMessage } from "@/lib/api";
import { Alert, Button, Card, Field, Input } from "@/components/ui";
import { useAuth } from "./auth-context";
import { cn } from "@/lib/cn";

/** Hanya izinkan redirect ke path internal (mencegah open redirect). */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

type FormValues = { name?: string; email: string; password: string; role?: "TRAVELER" | "CONTRIBUTOR" };

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { setUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const isRegister = mode === "register";

  const { register, handleSubmit, formState, setError, watch } = useForm<FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver((isRegister ? registerSchema : loginSchema) as any),
    defaultValues: { role: "TRAVELER" },
  });
  const err = formState.errors;
  const role = watch("role");

  async function onSubmit(values: FormValues) {
    setServerError(null);
    try {
      const r = await api<{ user: UserDTO }>(isRegister ? "/api/auth/register" : "/api/auth/login", { method: "POST", json: values });
      setUser(r.user);
      router.push(next);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [k, v] of Object.entries(e.fields)) setError(k as keyof FormValues, { message: v });
      }
      setServerError(errorMessage(e));
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">{isRegister ? "Buat akun NusaJejak" : "Masuk ke NusaJejak"}</h1>
      <p className="mt-1 text-sm text-ink-muted">
        {isRegister ? "Simpan destinasi favorit, ikuti kegiatan budaya, atau bagikan cerita lokal." : "Selamat datang kembali."}
      </p>
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
        {isRegister && (
          <Field label="Nama" htmlFor="name" error={err.name?.message} required>
            <Input id="name" autoComplete="name" aria-invalid={!!err.name} {...register("name")} />
          </Field>
        )}
        <Field label="Email" htmlFor="email" error={err.email?.message} required>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!err.email} {...register("email")} />
        </Field>
        <Field
          label="Kata sandi"
          htmlFor="password"
          error={err.password?.message}
          hint={isRegister ? "Minimal 8 karakter, berisi huruf dan angka." : undefined}
          required
        >
          <Input id="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} aria-invalid={!!err.password} {...register("password")} />
        </Field>
        {isRegister && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ocean-800">Saya mendaftar sebagai</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: "TRAVELER", t: "Wisatawan", d: "Menjelajah & ikut kegiatan" },
                { v: "CONTRIBUTOR", t: "Kontributor Lokal", d: "Berbagi cerita & membuat kegiatan" },
              ].map((o) => (
                <label
                  key={o.v}
                  className={cn(
                    "cursor-pointer rounded-xl border p-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-600",
                    role === o.v ? "border-teal-600 bg-teal-600/5" : "border-ocean-800/15 bg-white",
                  )}
                >
                  <input type="radio" value={o.v} className="sr-only" {...register("role")} />
                  <span className="block font-semibold">{o.t}</span>
                  <span className="text-xs text-ink-muted">{o.d}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
          {isRegister ? "Daftar" : "Masuk"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={`${isRegister ? "/masuk" : "/daftar"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-teal-700 hover:underline">
          {isRegister ? "Masuk" : "Daftar sekarang"}
        </Link>
      </p>
    </Card>
  );
}
