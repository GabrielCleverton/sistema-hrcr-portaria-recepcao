"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import Topbar from "@/components/Topbar";
import BrandMark from "@/components/BrandMark";
import { getToken } from "@/lib/api";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isLogin = path === "/login";
  const [checked, setChecked] = useState(false);

  useEffect(() => { setChecked(true); }, []);

  useEffect(() => {
    if (!checked || isLogin) return;
    if (!getToken()) {
      const next = encodeURIComponent(path || "/");
      router.replace(`/login?next=${next}`);
    }
  }, [checked, isLogin, path, router]);

  if (isLogin) return <>{children}</>;

  if (!checked) {
    return (
      <div className="app-loading">
        <BrandMark size={46} />
        <span>Carregando sistema...</span>
      </div>
    );
  }

  if (!getToken()) {
    return (
      <div className="app-loading">
        <BrandMark size={46} />
        <span>Redirecionando para o login...</span>
      </div>
    );
  }

  return (
    <div className="app">
      <Nav />
      <div className="main">
        <Topbar />
        <main className="content">{children}</main>
        <footer className="footer no-print">
          <span>HRCR — Secretaria de Estado da Saúde • Governo da Paraíba</span>
          <span>Uso interno • Dados tratados conforme LGPD e sigilo assistencial</span>
        </footer>
      </div>
    </div>
  );
}
