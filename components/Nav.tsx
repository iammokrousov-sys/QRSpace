"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export default function Nav() {
  const { data: session, status } = useSession();

  return (
    <nav className="flex items-center gap-4 font-mono text-xs uppercase tracking-widest">
      {status === "loading" && <span className="text-ink-soft">…</span>}

      {status === "authenticated" && session?.user && (
        <>
          <Link href="/dashboard" className="hover:text-accent transition-colors">
            мои коды
          </Link>
          <span className="text-ink-soft hidden sm:inline">{session.user.email}</span>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="hover:text-accent transition-colors"
          >
            выйти
          </button>
        </>
      )}

      {status === "unauthenticated" && (
        <>
          <Link href="/login" className="hover:text-accent transition-colors">
            вход
          </Link>
          <Link href="/register" className="hover:text-accent transition-colors">
            регистрация
          </Link>
        </>
      )}
    </nav>
  );
}
