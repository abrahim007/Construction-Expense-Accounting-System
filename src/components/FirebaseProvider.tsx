import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../firebase';
import type { Language } from '../types';
import { UI_TEXT } from '../i18n';
import { Building2, ArrowRight } from 'lucide-react';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function FirebaseProvider({
  children,
  lang,
  onLangChange,
}: {
  children: React.ReactNode;
  lang: Language;
  onLangChange: (lang: Language) => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-10 w-full bg-slate-200 rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    const t = UI_TEXT[lang];
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between p-6 md:p-10">
        <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-slate-900 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              {t.appTitle}
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLangChange('bn')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === 'bn'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাংলা
            </button>
          </div>
        </header>

        <main className="max-w-5xl w-full mx-auto my-auto py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span>4th Floor Project</span>
              <span aria-hidden="true">·</span>
              <span>Daily Khata</span>
              <span aria-hidden="true">·</span>
              <span>Material & Labor Accounting</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              {t.signInTitle}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {t.signInSubtitle}
            </p>

            {authError && (
              <div className="p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {authError}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{signingIn ? '...' : t.signInButton}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {lang === 'en'
                ? 'Complete A-to-Z Construction Tracking'
                : 'এ-টু-জেড নির্মাণ হিসাব ব্যবস্থাপনা'}
            </h2>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-slate-700 font-medium">
                  {lang === 'en' ? 'Daily Expenses' : 'প্রতিদিনের খরচ'}
                </span>
                <span className="text-xs text-slate-500 text-right">
                  {lang === 'en'
                    ? 'Cement, rod, brick, transport, nasta'
                    : 'সিমেন্ট, রড, ইট, ভাড়া, নাস্তা'}
                </span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-slate-700 font-medium">
                  {lang === 'en' ? 'Stock & Usage' : 'মালামাল ও স্টক'}
                </span>
                <span className="text-xs text-slate-500 text-right">
                  {lang === 'en'
                    ? 'Purchased vs. used & site balance'
                    : 'ক্রয়, ব্যবহার ও বর্তমান মজুদ'}
                </span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-slate-700 font-medium">
                  {lang === 'en' ? 'Mistri & Contractor' : 'মিস্ত্রি ও ঠিকাদার'}
                </span>
                <span className="text-xs text-slate-500 text-right">
                  {lang === 'en'
                    ? 'Daily hajira, advance & due'
                    : 'হাজিরা, অগ্রিম ও বকেয়া হিসাব'}
                </span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-slate-700 font-medium">
                  {lang === 'en' ? 'Shop Baki & Funds' : 'দোকান বাকি ও জমা'}
                </span>
                <span className="text-xs text-slate-500 text-right">
                  {lang === 'en'
                    ? 'Hardware dues & cash in hand'
                    : 'দোকানের পাওনা ও হাতে নগদ'}
                </span>
              </div>
            </div>
          </div>
        </main>

        <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 flex items-center justify-between">
          <span>{t.appTitle}</span>
          <span>
            {lang === 'en'
              ? 'Private & cloud-synced to your account'
              : 'আপনার অ্যাকাউন্টে সুরক্ষিত ও সংরক্ষিত'}
          </span>
        </footer>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, authReady, signOut: signOutUser }}>
      {children}
    </AuthContext.Provider>
  );
}
