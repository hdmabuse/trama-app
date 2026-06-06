"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher'

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setError("Email ou senha inválidos, ou conta desativada.");
    else router.push("/dashboard");
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4 sm:px-0">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-stone-200 mx-4 sm:mx-auto p-6 sm:p-10">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black text-trama-500 tracking-tight mb-1">trama</h1>
          <p className="text-sm text-stone-400">Pesquisa qualitativa que se compõe</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-trama-500/30 focus:border-trama-500 transition" placeholder="seu@email.com" />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1.5">Senha</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-trama-500/30 focus:border-trama-500 transition" placeholder="••••••••" />
          </div>
          {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="absolute top-4 right-4">
  <LocaleSwitcher variant="light" />
</div>
<button type="submit" disabled={loading}
  className="w-full py-2.5 bg-trama-500 hover:bg-trama-600 text-white font-medium text-base sm:text-sm rounded-lg transition disabled:opacity-50 min-h-[44px]">
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
        <div className="text-center mt-6 space-y-2">
          <a href="/cadastro" className="block text-sm text-trama-500 font-medium">Criar conta grátis</a>
          <a href="/constituicao" className="block text-xs text-stone-400 hover:text-stone-600">Constituição ética</a>
        </div>
        <p className="text-center text-xs text-stone-400 mt-6">trama.app.br</p>
      </div>
    </div>
  );
}
