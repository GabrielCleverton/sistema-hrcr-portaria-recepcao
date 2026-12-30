"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import BrandMark from "@/components/BrandMark";
import { API_BASE, clearSession, setSession } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [next, setNext] = useState("/");

  useEffect(() => {
    clearSession();
    const params = new URLSearchParams(window.location.search);
    const target = params.get("next");
    if (target && target.startsWith("/") && !target.startsWith("//")) setNext(target);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const text = await res.text();
      let data: any = null;
      try { data = JSON.parse(text); } catch {}
      if (!res.ok) {
        throw new Error(data?.message || text || "Não foi possível entrar.");
      }
      if (!data?.token) throw new Error("Resposta de login inválida.");
      setSession(data.token, data.user);
      router.replace(next);
    } catch (e: any) {
      setErr(e.message || "Falha de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <div className="login-brand-top">
          <BrandMark size={78} />
          <div className="login-brand-caption">Portaria &amp; Recepção</div>
        </div>

        <div className="login-brand-copy">
          <h1>Controle de acesso com segurança e rastreabilidade.</h1>
        </div>

        <div className="login-brand-foot">
          <span>Secretaria de Estado da Saúde • Governo da Paraíba</span>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-mobile-brand">
            <BrandMark size={62} />
          </div>

          <div className="login-head">
            <span className="login-kicker">Acesso restrito</span>
            <h2>Entrar no sistema</h2>
          </div>

          {err && (
            <div className="alert alert-error" role="alert">
              <Icon name="alert" size={17} /><span>{err}</span>
            </div>
          )}

          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="login-user">Usuário</label>
              <div className="login-input-icon">
                <Icon name="user" size={17} />
                <input
                  id="login-user"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="Seu usuário"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="login-pass">Senha</label>
              <div className="login-input-icon">
                <Icon name="lock" size={17} />
                <input
                  id="login-pass"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  required
                />
                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={17} />
                </button>
              </div>
            </div>

            <button className="btn btn-primary login-submit" type="submit" disabled={loading}>
              <Icon name="door" size={17} />
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <div className="login-help">
            <Icon name="shield" size={15} />
            <span>Esqueceu a senha? Contate o administrador do sistema.</span>
          </div>
        </div>

        <p className="login-copyright">
          Uso interno • Dados tratados conforme LGPD e sigilo assistencial
        </p>
      </section>
    </div>
  );
}
