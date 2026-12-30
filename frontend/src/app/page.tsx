"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { api, fmtDateTime, fmtDate, label, monthStartISO, todayISO } from "@/lib/api";

function initials(name?: string) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function Home() {
  const [stats, setStats] = useState<any>(null);
  const [accesses, setAccesses] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/stats?from=${monthStartISO()}&to=${todayISO()}`),
      api.get(`/access?from=${monthStartISO()}&to=${todayISO()}`),
    ])
      .then(([s, a]) => {
        setStats(s);
        setAccesses(a.slice(0, 7));
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const excecoes = stats
    ? stats.excecoesDirecaoGeral +
      stats.excecoesDirecaoTecnica +
      stats.excecoesJuridico +
      stats.excecoesEquipeMedica +
      stats.excecoesServicoSocial
    : 0;

  const kpis: { label: string; value: any; icon: string; tone: string; foot: string }[] = stats
    ? [
        { label: "Visitas · 14h às 15h", value: stats.visitas14_15, icon: "clock", tone: "", foot: "Enfermarias — entradas de visitantes" },
        { label: "Visitas · 19h às 20h", value: stats.visitas19_20, icon: "calendar", tone: "navy", foot: "Enfermarias — entradas de visitantes" },
        { label: "Trocas · 07h às 09h", value: stats.trocas07_09, icon: "swap", tone: "gold", foot: "Trocas de acompanhantes registradas" },
        { label: "Trocas · 18h às 20h", value: stats.trocas18_20, icon: "swap", tone: "", foot: "Trocas de acompanhantes registradas" },
        { label: "Exceções autorizadas", value: excecoes, icon: "shield", tone: "gold", foot: "Com responsável e motivo registrados" },
        { label: "Ocorrências de conflito", value: stats.ocorrenciasConflito, icon: "alert", tone: "danger", foot: "Registradas e encaminhadas ao setor" },
        { label: "Acompanhantes ativos", value: stats.acompanhantesAtivos, icon: "users", tone: "green", foot: "Permanência em acompanhamento" },
        { label: "Total de acessos", value: stats.totalAcessos, icon: "door", tone: "navy", foot: "Entradas registradas no período" },
      ]
    : [];

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">Visão executiva</div>
          <h1 className="page-title">Painel de controle</h1>
        </div>
      </div>

      {err && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={17} />
          <span>
            Não foi possível carregar os dados: {err}. Verifique se o backend Spring está em execução em 127.0.0.1:8080.
          </span>
        </div>
      )}

      <section className="hero">
        <div className="hero-eyebrow">
          <Icon name="shield" size={15} />
          Protocolo institucional • 2026
        </div>
        <h2 className="hero-title">Acesso organizado para um cuidado mais seguro</h2>

        <div className="flow" aria-label="Fluxo universal de chegada">
          {["Acolher", "Identificar", "Credenciar", "Orientar", "Registrar"].map((step, i) => (
            <span key={step} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <span className="flow-step">
                <span className="flow-num">{String(i + 1).padStart(2, "0")}</span>
                {step}
              </span>
              {i < 4 && (
                <span className="flow-arrow">
                  <Icon name="arrowRight" size={14} />
                </span>
              )}
            </span>
          ))}
        </div>

        <div className="hero-actions">
          <Link className="btn btn-gold" href="/visitas">
            <Icon name="plus" size={16} />
            Registrar acesso
          </Link>
          <Link className="btn btn-ghost-light" href="/relatorios">
            <Icon name="report" size={16} />
            Gerar relatório do período
          </Link>
        </div>
      </section>

      <div className="section-head">
        <h2 className="section-title">Indicadores do mês</h2>
        <span className="section-meta">
          {stats ? `Período: ${fmtDate(stats.from)} a ${fmtDate(stats.to)}` : "Carregando período..."}
        </span>
      </div>

      {loading ? (
        <div className="alert alert-info">
          <Icon name="refresh" size={16} />
          <span>Carregando indicadores...</span>
        </div>
      ) : (
        <div className="grid grid-4">
          {kpis.map((k) => (
            <div className="card kpi" key={k.label}>
              <div className="kpi-top">
                <div className="kpi-label">{k.label}</div>
                <div className={"kpi-icon " + k.tone}>
                  <Icon name={k.icon} size={18} />
                </div>
              </div>
              <div className="kpi-value">{k.value ?? 0}</div>
              <div className="kpi-foot">{k.foot}</div>
            </div>
          ))}
        </div>
      )}

      <div className="split-wide" style={{ marginTop: 28 }}>
        <div style={{ minWidth: 0 }}>
          <div className="section-head" style={{ marginTop: 0 }}>
            <h2 className="section-title">Últimos acessos registrados</h2>
            <Link className="link" href="/relatorios">
              Ver todos <Icon name="arrowRight" size={13} />
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pessoa</th>
                  <th>Destino / setor</th>
                  <th>Entrada</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {accesses.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="person">
                        <span className={"avatar " + (a.personType === "VISITANTE" ? "teal" : a.personType === "ACOMPANHANTE" ? "gold" : "")}>
                          {initials(a.personName)}
                        </span>
                        <div>
                          <div className="cell-main">{a.personName || "-"}</div>
                          <div className="cell-sub">{label(a.personType)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{a.destination || label(a.sector)}</div>
                      {a.patientName && <div className="cell-sub">Paciente: {a.patientName}</div>}
                    </td>
                    <td className="num">{fmtDateTime(a.entryTime)}</td>
                    <td>
                      <span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span>
                    </td>
                  </tr>
                ))}
                {!accesses.length && !loading && (
                  <tr>
                    <td colSpan={4} className="empty">
                      Nenhum acesso registrado no período. Use “Registrar acesso” para começar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="section-title" style={{ marginTop: 0 }}>
            Horários institucionais
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {[
              ["Visitas em enfermarias", "14h às 15h e 19h às 20h"],
              ["Visitas em UTI", "15h às 15h30"],
              ["Troca de acompanhantes", "07h às 09h e 18h às 20h"],
            ].map(([t, h]) => (
              <div className="hour-chip" key={t}>
                <Icon name="clock" size={17} />
                <div>
                  <strong>{t}</strong>
                  <span>{h}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
