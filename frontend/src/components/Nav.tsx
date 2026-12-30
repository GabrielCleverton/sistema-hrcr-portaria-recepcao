"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

type NavItem = { href: string; label: string; icon: string };

/** Submenus de Acesso e Portaria: abrem as páginas operacionais de acesso. */
const accessItems: NavItem[] = [
  { href: "/visitas", label: "Visitas", icon: "calendar" },
  { href: "/trocas", label: "Trocas", icon: "swap" },
  { href: "/todas-trocas", label: "Todas as Trocas", icon: "clipboard" },
  { href: "/fornecedores", label: "Fornecedores", icon: "building" },
  { href: "/autoridades", label: "Autoridades", icon: "shield" },
];

const topItems: NavItem[] = [
  { href: "/", label: "Painel", icon: "dashboard" },
  { href: "/pacientes", label: "Pacientes", icon: "search" },
];

const managementItems: NavItem[] = [
  { href: "/relatorios", label: "Relatórios / Impressão", icon: "report" },
];

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(true);

  const inAccess = accessItems.some((it) => path === it.href);

  useEffect(() => {
    setOpen(false);
    if (accessItems.some((it) => it.href === path)) setAccessOpen(true);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  function renderLink(it: NavItem) {
    const active = path === it.href;
    return (
      <Link
        key={it.href}
        href={it.href}
        className={"nav-item" + (active ? " active" : "")}
        aria-current={active ? "page" : undefined}
      >
        <Icon name={it.icon} size={18} />
        {it.label}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        className="menu-btn no-print"
        aria-label="Abrir menu de navegação"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" size={20} />
      </button>

      {open && (
        <div className="sidebar-overlay no-print" onClick={() => setOpen(false)} aria-hidden="true" />
      )}

      <aside className={"sidebar no-print" + (open ? " open" : "")} aria-label="Navegação principal">
        <button
          type="button"
          className="sidebar-close"
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
        >
          <Icon name="x" size={18} />
        </button>

        <Link href="/" className="brand brand-stack" style={{ textDecoration: "none", color: "inherit" }} aria-label="Ir para o painel">
          <span className="brand-logo-tile">
            <img src="/hospital-logo.png" alt="Hospital Regional de Catolé do Rocha — Dr. Américo Maia de Vasconcelos" />
          </span>
          <span className="brand-sub brand-caption">Portaria &amp; Recepção</span>
        </Link>

        <div>
          <div className="nav-group-label">Operação</div>
          <nav className="nav">
            {topItems.map(renderLink)}

            <button
              type="button"
              className={
                "nav-item nav-parent" +
                (inAccess ? " has-active" : "") +
                (accessOpen ? " open" : "")
              }
              onClick={() => setAccessOpen((v) => !v)}
              aria-expanded={accessOpen}
              aria-controls="nav-acesso-portaria"
            >
              <Icon name="door" size={18} />
              Acesso e Portaria
              <Icon name="chevronDown" size={15} className="nav-chevron" />
            </button>
            {accessOpen && (
              <div id="nav-acesso-portaria" className="nav-sub" role="group" aria-label="Acesso e Portaria">
                {accessItems.map(renderLink)}
              </div>
            )}
          </nav>
        </div>

        <div>
          <div className="nav-group-label">Gestão</div>
          <nav className="nav">
            {managementItems.map(renderLink)}
          </nav>
        </div>

        <div className="sidebar-foot">
          <div className="sidebar-foot-text">
            Secretaria de Estado da Saúde
            <br />
            Governo da Paraíba • 2026
          </div>
        </div>
      </aside>
    </>
  );
}
