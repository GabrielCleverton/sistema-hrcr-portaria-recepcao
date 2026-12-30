"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { clearSession, getStoredUser } from "@/lib/api";

const roleLabels: Record<string, string> = {
  ADMIN: "Administrador",
  GESTAO: "Gestão",
  PORTARIA: "Portaria / Recepção",
};

function initials(name?: string) {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

export default function Topbar() {
  const [today, setToday] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const raw = new Date().toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).replace(".", "");
    setToday(raw.charAt(0).toUpperCase() + raw.slice(1));
    setUser(getStoredUser());
  }, []);

  function logout() {
    clearSession();
    window.location.href = "/login";
  }

  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <div className="topbar-kicker">Hospital Regional de Catolé do Rocha</div>
        <div className="topbar-title">Controle de Acesso, Visitas e Acompanhantes</div>
      </div>
      <div className="topbar-right">
        <span className="status-pill">
          <span className="status-dot" />
          Sistema operacional
        </span>
        <span className="date-pill" suppressHydrationWarning>
          <Icon name="calendar" size={14} />
          {today || "Hoje"}
        </span>
        <div className="topbar-user">
          <span className="avatar teal topbar-avatar">{initials(user?.displayName || user?.username)}</span>
          <div className="topbar-user-info">
            <div className="topbar-user-name">{user?.displayName || user?.username || "Usuário"}</div>
            <div className="topbar-user-role">{roleLabels[user?.role] || user?.role || "Sessão ativa"}</div>
          </div>
          <button type="button" className="icon-btn" onClick={logout} title="Sair do sistema" aria-label="Sair do sistema">
            <Icon name="logout" size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
