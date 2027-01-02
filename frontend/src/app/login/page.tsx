'use client';

import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/login', {
        email: form.get('email'),
        password: form.get('password'),
      });
      router.replace('/');
    } catch (e) {
      setError(isAxiosError(e) && e.response?.data?.error ? e.response.data.error : 'Login failed. Please try again.');
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f4f1e9] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#101b2c] px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="pointer-events-none absolute -right-32 top-20 size-[28rem] rounded-full border border-[#d6b35f]/15" />
        <div className="pointer-events-none absolute -right-16 top-36 size-[20rem] rounded-full border border-[#d6b35f]/20" />
        <div className="pointer-events-none absolute -bottom-40 -left-28 size-[30rem] rounded-full bg-[#c7a14a]/[0.08] blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl border border-[#d6b35f]/40 bg-[#d6b35f]/10 font-serif text-2xl font-bold text-[#e1c477]">
            P
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide">Panthera Operations</p>
            <p className="text-xs text-slate-400">Asset intelligence</p>
          </div>
        </div>

        <div className="relative z-10 my-12 max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#d6b35f]/25 bg-[#d6b35f]/[0.08] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e1c477]">
            <span className="size-1.5 rounded-full bg-[#d6b35f]" />
            Decision support workspace
          </p>
          <h1 className="mt-7 font-serif text-5xl font-medium leading-[1.12] tracking-tight xl:text-6xl">
            Clarity for
            <br />
            every asset.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
            A dependable view of fleet health, maintenance, and operational alerts—so your team can focus on what needs attention.
          </p>

          <div className="mt-10 grid max-w-lg grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
              <p className="font-serif text-2xl text-[#e1c477]">01</p>
              <p className="mt-1 text-xs font-medium text-slate-300">One operational picture</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
              <p className="font-serif text-2xl text-[#e1c477]">24/7</p>
              <p className="mt-1 text-xs font-medium text-slate-300">Status at a glance</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Secure access for authorized operations teams
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#101b2c] font-serif text-xl font-bold text-[#e1c477]">
              P
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172235]">Panthera Operations</p>
              <p className="text-xs text-[#7a8390]">Asset intelligence</p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#e2dccf] bg-white p-6 shadow-[0_24px_70px_rgba(16,27,44,0.09)] sm:p-9">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a7930]">
                Secure sign in
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#172235]">
                Welcome back
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#77808c]">
                Sign in to review asset status and operational alerts.
              </p>
            </div>

            <form onSubmit={login} className="flex flex-col gap-5">
              <label htmlFor="email" className="text-xs font-semibold text-[#4e5a6b]">
                Work email
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="name@company.com"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#ded8cb] bg-[#fbfaf7] px-3.5 text-sm text-[#253248] outline-none transition placeholder:text-[#a3a9b0] focus:border-[#b28d39] focus:ring-4 focus:ring-[#c7a14a]/15"
                />
              </label>

              <label htmlFor="password" className="text-xs font-semibold text-[#4e5a6b]">
                Password
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-[#ded8cb] bg-[#fbfaf7] px-3.5 text-sm text-[#253248] outline-none transition placeholder:text-[#a3a9b0] focus:border-[#b28d39] focus:ring-4 focus:ring-[#c7a14a]/15"
                />
              </label>

              {error && (
                <p id="login-error" role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">
                  {error}
                </p>
              )}

              <button
                disabled={busy}
                className="mt-1 flex min-h-12 items-center justify-center rounded-xl bg-[#bd9741] px-5 text-sm font-semibold text-[#172235] shadow-sm transition hover:bg-[#d1ad5b] focus:outline-none focus:ring-4 focus:ring-[#c7a14a]/25 disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? 'Signing in…' : 'Sign in to workspace'}
              </button>
            </form>

            <div className="mt-7 flex items-start gap-3 border-t border-[#eee9df] pt-5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f3f0e9] text-[#8a7138]">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                  <path d="M6.5 8V6a3.5 3.5 0 1 1 7 0v2m-8 .5h9A1.5 1.5 0 0 1 16 10v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 16v-6a1.5 1.5 0 0 1 1.5-1.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="text-xs leading-5 text-[#7a8390]">
                Your session is protected. Only authorized users can access asset information.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#8a929c]">
            Panthera Asset Status Service
          </p>
        </div>
      </section>
    </main>
  );
}
