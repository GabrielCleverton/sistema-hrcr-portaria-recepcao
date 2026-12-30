"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import BrandMark from "@/components/BrandMark";
import PatientReportParts from "@/components/PatientReportParts";
import { api, docType, fmtDate, fmtDateTime, label, maskDocument, monthStartISO, todayISO } from "@/lib/api";

type ReportTab =
  | "INDICADORES"
  | "PACIENTE_GERAL"
  | "PACIENTE"
  | "VISITANTE"
  | "ACOMPANHANTE"
  | "FORNECEDOR"
  | "AUTORIDADE"
  | "EXTERNOS"
  | "VISITAS";

const TABS: { id: ReportTab; label: string }[] = [
  { id: "INDICADORES", label: "Indicadores" },
  { id: "PACIENTE_GERAL", label: "Geral do paciente" },
  { id: "PACIENTE", label: "Pacientes" },
  { id: "VISITANTE", label: "Visitantes" },
  { id: "ACOMPANHANTE", label: "Acompanhantes" },
  { id: "FORNECEDOR", label: "Fornecedores" },
  { id: "AUTORIDADE", label: "Autoridades" },
  { id: "EXTERNOS", label: "Fornecedores e Autoridades" },
  { id: "VISITAS", label: "Visitas e Trocas" },
];

const TYPE_TABS: ReportTab[] = ["PACIENTE", "VISITANTE", "ACOMPANHANTE", "FORNECEDOR", "AUTORIDADE"];

function tabLabel(tab: ReportTab) {
  if (tab === "INDICADORES") return "Indicadores";
  if (tab === "PACIENTE_GERAL") return "Geral do paciente";
  if (tab === "EXTERNOS") return "Fornecedores e Autoridades";
  if (tab === "VISITAS") return "Visitas e Trocas";
  return label(tab) + "s";
}

export default function RelatoriosPage() {
  const [tab, setTab] = useState<ReportTab>("INDICADORES");
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [stats, setStats] = useState<any>(null);
  const [occs, setOccs] = useState<any[]>([]);
  const [typeAccesses, setTypeAccesses] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientReport, setPatientReport] = useState<any>(null);
  const [generalVisits, setGeneralVisits] = useState<any[]>([]);
  const [generalSwaps, setGeneralSwaps] = useState<any[]>([]);
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<any[]>([]);
  const [saved, setSaved] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [generatedAt, setGeneratedAt] = useState("");

  const isTypeTab = TYPE_TABS.includes(tab);
  const selectedCpf: string | null = selectedPatient?.cpf || null;

  const load = useCallback(() => {
    setErr(""); setLoading(true);
    const scope = selectedCpf ? `&patientCpf=${encodeURIComponent(selectedCpf)}` : "";
    if (tab === "INDICADORES") {
      Promise.all([
        api.get(`/stats?from=${from}&to=${to}${scope}`),
        api.get(`/occurrences?from=${from}&to=${to}${scope}`),
      ])
        .then(([s, o]) => {
          setStats(s); setOccs(o);
          setGeneratedAt(new Date().toISOString());
        })
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    } else if (tab === "PACIENTE_GERAL") {
      if (!selectedCpf) {
        setPatientReport(null);
        setLoading(false);
        return;
      }
      api
        .get(`/patients/${selectedCpf}/report?from=${from}&to=${to}`)
        .then((r) => {
          setPatientReport(r);
          setGeneratedAt(new Date().toISOString());
        })
        .catch((e) => { setPatientReport(null); setErr(e.message); })
        .finally(() => setLoading(false));
    } else if (tab === "EXTERNOS") {
      // Fornecedores e autoridades são contados à parte, sem vínculo com paciente.
      api
        .get(`/stats?from=${from}&to=${to}`)
        .then((s) => {
          setStats(s);
          setGeneratedAt(new Date().toISOString());
        })
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    } else if (tab === "VISITAS") {
      if (selectedCpf) {
        api
          .get(`/patients/${selectedCpf}/report?from=${from}&to=${to}`)
          .then((r) => {
            setPatientReport(r); setGeneralVisits([]); setGeneralSwaps([]);
            setGeneratedAt(new Date().toISOString());
          })
          .catch((e) => { setPatientReport(null); setErr(e.message); })
          .finally(() => setLoading(false));
      } else {
        Promise.all([
          api.get(`/access?from=${from}&to=${to}&type=VISITANTE`),
          api.get(`/swaps?from=${from}&to=${to}`),
        ])
          .then(([v, s]) => {
            setGeneralVisits(Array.isArray(v) ? v : []);
            setGeneralSwaps(Array.isArray(s) ? s : []);
            setPatientReport(null);
            setGeneratedAt(new Date().toISOString());
          })
          .catch((e) => setErr(e.message))
          .finally(() => setLoading(false));
      }
    } else if (tab === "ACOMPANHANTE") {
      // Acompanhantes ficam no cadastro próprio (Companion), não em AccessRecord.
      api
        .get(`/companions?from=${from}&to=${to}${scope}`)
        .then((a) => {
          setTypeAccesses(Array.isArray(a) ? a : []);
          setGeneratedAt(new Date().toISOString());
        })
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    } else {
      api
        .get(`/access?from=${from}&to=${to}&type=${tab}${scope}`)
        .then((a) => {
          setTypeAccesses(Array.isArray(a) ? a : []);
          setGeneratedAt(new Date().toISOString());
        })
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    }
  }, [tab, from, to, selectedCpf]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem("hrcr-reports") || "[]")); } catch {}
  }, []);

  useEffect(() => {
    if (selectedPatient) return;
    const term = patientQuery.trim();
    if (!term) { setPatientResults([]); return; }
    const t = setTimeout(() => {
      api.get(`/patients?q=${encodeURIComponent(term)}`)
        .then((r) => setPatientResults(Array.isArray(r) ? r : []))
        .catch(() => setPatientResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [patientQuery, selectedPatient]);

  const kpis: [string, any][] = stats
    ? [
        ["Entradas registradas — visitas 14h às 15h", stats.visitas14_15],
        ["Entradas registradas — visitas 19h às 20h", stats.visitas19_20],
        ["Trocas de acompanhantes — 07h às 09h", stats.trocas07_09],
        ["Trocas de acompanhantes — 18h às 20h", stats.trocas18_20],
        ["Acompanhantes registrados no período", stats.totalAcompanhantes],
        ["Exceções autorizadas — Direção Geral", stats.excecoesDirecaoGeral],
        ["Exceções autorizadas — Direção Técnica", stats.excecoesDirecaoTecnica],
        ["Exceções autorizadas — Jurídico", stats.excecoesJuridico],
        ["Exceções autorizadas — Equipe médica plantonista", stats.excecoesEquipeMedica],
        ["Exceções autorizadas — Serviço Social", stats.excecoesServicoSocial],
        ["Nº de ocorrências de conflito", stats.ocorrenciasConflito],
        ["Falhas de credencial", stats.falhasCredencial],
        ["Queixas de privacidade", stats.queixasPrivacidade],
      ]
    : [];

  const totalRegistros = useMemo(
    () => (stats
      ? Number(stats.totalAcessos || 0) + Number(stats.totalTrocas || 0) + Number(stats.totalAcompanhantes || 0) + occs.length
      : 0),
    [stats, occs]
  );

  const typeSummary = useMemo(() => {
    const list = typeAccesses;
    if (tab === "ACOMPANHANTE") {
      return {
        total: list.length,
        inside: list.filter((c) => c.active).length,
        out: list.filter((c) => !c.active).length,
        exceptions: 0,
        urgency: 0,
      };
    }
    return {
      total: list.length,
      inside: list.filter((a) => a.status === "DENTRO").length,
      out: list.filter((a) => a.status === "SAIU").length,
      exceptions: list.filter((a) => a.exceptionCase).length,
      urgency: list.filter((a) => a.urgency).length,
    };
  }, [typeAccesses, tab]);

  const patientVisits = useMemo(
    () => (patientReport?.accesses || []).filter(
      (a: any) => a.personType === "VISITANTE"
    ),
    [patientReport]
  );

  const canSave =
    tab === "INDICADORES" || tab === "EXTERNOS"
      ? !!stats
      : tab === "PACIENTE_GERAL"
      ? !!patientReport
      : tab === "VISITAS"
      ? (selectedCpf ? !!patientReport : !loading && !err)
      : !loading && !err;
  const canPrint = canSave;

  const scopeText = tab === "EXTERNOS"
    ? "Geral — fornecedores e autoridades (fora da contagem de pacientes)"
    : selectedPatient
    ? `Paciente: ${selectedPatient.name || "Sem nome"} — ${docType(selectedPatient.cpf)} ${maskDocument(selectedPatient.cpf)}`
    : "Geral — todos os pacientes";

  function resetLoaded() {
    setStats(null);
    setOccs([]);
    setTypeAccesses([]);
    setPatientReport(null);
    setGeneralVisits([]);
    setGeneralSwaps([]);
    setErr(""); setMsg("");
  }

  function changeTab(next: ReportTab) {
    if (next === tab) return;
    resetLoaded();
    setTab(next);
  }

  /** Ao escolher um paciente, abre o relatório geral dele (separado por partes). */
  function selectPatientForReport(p: any) {
    setSelectedPatient(p);
    setPatientQuery(p.name || maskDocument(p.cpf));
    setPatientResults([]);
    resetLoaded();
    setTab("PACIENTE_GERAL");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearPatientScope() {
    setSelectedPatient(null);
    setPatientReport(null);
    setPatientQuery("");
    setPatientResults([]);
    setMsg("");
    if (tab === "PACIENTE_GERAL") {
      resetLoaded();
      setTab("INDICADORES");
    }
  }

  function saveSnapshot() {
    let summary = "";
    const scopeLabel = selectedPatient ? `${selectedPatient.name || docType(selectedPatient.cpf)}` : "Geral";
    if (tab === "INDICADORES" && stats) {
      summary = `${scopeLabel} • ${stats.totalAcessos} acessos • ${stats.totalAcompanhantes ?? 0} acompanhantes • ${stats.totalTrocas} trocas • ${stats.ocorrenciasConflito} conflitos`;
    } else if (tab === "PACIENTE_GERAL") {
      summary = `${scopeLabel} • ${patientReport?.totalAccesses ?? 0} acessos • ${patientReport?.totalCompanions ?? 0} acompanhantes • ${patientReport?.totalSwaps ?? 0} trocas • ${patientReport?.totalOccurrences ?? 0} ocorrências`;
    } else if (tab === "EXTERNOS") {
      summary = `Geral • ${stats?.totalFornecedores ?? 0} fornecedores • ${stats?.totalAutoridades ?? 0} autoridades (total ${stats?.totalExternos ?? 0})`;
    } else if (tab === "VISITAS") {
      summary = selectedPatient
        ? `${scopeLabel} • ${patientReport?.totalSwaps ?? 0} trocas • ${patientVisits.length} visitas`
        : `Geral • ${generalSwaps.length} trocas • ${generalVisits.length} visitas`;
    } else if (isTypeTab) {
      summary = tab === "ACOMPANHANTE"
        ? `${typeAccesses.length} acompanhantes — ${tabLabel(tab)} • ${scopeLabel}`
        : `${typeAccesses.length} acessos — ${tabLabel(tab)} • ${scopeLabel}`;
    }
    const snap = {
      id: Date.now(), tab, from, to, created: new Date().toISOString(), summary,
      patient: tab === "EXTERNOS" ? null : (selectedPatient || null),
    };
    const next = [snap, ...saved.filter((s) => !(
      s.tab === tab && s.from === from && s.to === to && (s.patient?.cpf || null) === (snap.patient?.cpf || null)
    ))];
    localStorage.setItem("hrcr-reports", JSON.stringify(next));
    setSaved(next);
    setMsg("Relatório salvo neste navegador. Você pode reabri-lo e imprimir depois.");
  }

  function removeSnapshot(id: number) {
    const next = saved.filter((s) => s.id !== id);
    localStorage.setItem("hrcr-reports", JSON.stringify(next));
    setSaved(next);
  }

  function loadSnapshot(s: any) {
    const t: ReportTab = s.tab || "INDICADORES";
    setTab(t);
    setFrom(s.from);
    setTo(s.to);
    setSelectedPatient(s.patient || null);
    setPatientQuery(s.patient ? (s.patient.name || maskDocument(s.patient.cpf)) : "");
    setPatientResults([]);
    setPatientReport(null);
    setStats(null);
    setOccs([]);
    setTypeAccesses([]);
    setGeneralVisits([]);
    setGeneralSwaps([]);
    setErr("");
    setMsg(`Relatório de ${tabLabel(t)} (${fmtDate(s.from)} a ${fmtDate(s.to)}) carregado. Use “Imprimir / Salvar PDF” para reimprimir.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const printTitle =
    tab === "INDICADORES"
      ? `Relatório de Indicadores (${scopeText}) — Departamento de Recepção e Portaria`
      : tab === "PACIENTE_GERAL"
      ? `Relatório Geral do Paciente (${scopeText}) — Departamento de Recepção e Portaria`
      : tab === "EXTERNOS"
      ? `Relatório de Fornecedores e Autoridades (${scopeText}) — Departamento de Recepção e Portaria`
      : tab === "VISITAS"
      ? `Relatório de Visitas e Trocas (${scopeText}) — Departamento de Recepção e Portaria`
      : tab === "ACOMPANHANTE"
      ? `Relatório de Acompanhantes (${scopeText}) — Departamento de Recepção e Portaria`
      : `Relatório de Acessos — ${tabLabel(tab)} (${scopeText}) — Departamento de Recepção e Portaria`;

  return (
    <div>
      <div className="page-head no-print">
        <div>
          <div className="crumb">Gestão • Auditoria e indicadores</div>
          <h1 className="page-title">Relatórios e impressão por período</h1>
        </div>
      </div>

      <div className="report-tabs no-print" role="tablist" aria-label="Tipo de relatório">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={"report-tab" + (tab === t.id ? " active" : "")}
            onClick={() => changeTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card filter-bar no-print">
        <div className="field">
          <label htmlFor="rp-from">De</label>
          <input id="rp-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rp-to">Até</label>
          <input id="rp-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={load} disabled={loading}>
          <Icon name="refresh" size={16} />
          {loading ? "Carregando..." : "Carregar período"}
        </button>
        <span className="spacer" />
        <button className="btn btn-light" onClick={saveSnapshot} disabled={!canSave}>
          <Icon name="save" size={16} />
          Salvar para impressão posterior
        </button>
        <button className="btn btn-dark" onClick={() => window.print()} disabled={!canPrint}>
          <Icon name="printer" size={16} />
          Imprimir / Salvar PDF
        </button>
      </div>

      <div className="card card-pad no-print" style={{ marginBottom: 16 }}>
        <div className="section-head" style={{ marginBottom: 10 }}>
          <h2 className="section-title" style={{ margin: 0 }}>Paciente do relatório</h2>
          <span className="section-meta">
            {tab === "EXTERNOS"
              ? "Fornecedores e autoridades são contados à parte, sem vínculo com paciente"
              : selectedPatient
              ? "Relatório individual (por paciente)"
              : "Relatório geral (todos os pacientes)"}
          </span>
        </div>
        {selectedPatient ? (
          <div className="report-meta">
            <span><strong>Paciente selecionado:</strong> {selectedPatient.name || "Sem nome"}</span>
            <span><strong>{docType(selectedPatient.cpf)}:</strong> {maskDocument(selectedPatient.cpf)}</span>
            <button type="button" className="btn btn-light btn-sm" onClick={clearPatientScope}>
              <Icon name="x" size={14} />
              Usar relatório geral
            </button>
          </div>
        ) : (
          <>
            <div className="field" style={{ maxWidth: 560, marginBottom: 0 }}>
              <label htmlFor="rp-patient">Pesquisar paciente por CPF, CNS ou nome (opcional)</label>
              <input
                id="rp-patient"
                value={patientQuery}
                onChange={(e) => setPatientQuery(e.target.value)}
                placeholder="Deixe em branco para o geral ou digite para escolher um paciente"
                autoComplete="off"
              />
            </div>
            {patientResults.length > 0 && (
              <div className="table-wrap" style={{ marginTop: 12 }}>
                <table>
                  <thead>
                    <tr>
                      <th>CPF / CNS</th>
                      <th>Paciente</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientResults.map((p) => (
                      <tr key={p.cpf}>
                        <td className="num">
                          {maskDocument(p.cpf)}
                          <div className="cell-sub">{docType(p.cpf)}</div>
                        </td>
                        <td><span className="cell-main">{p.name || "Sem nome cadastrado"}</span></td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => selectPatientForReport(p)}
                          >
                            Selecionar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {err && (
        <div className="alert alert-error no-print" role="alert">
          <Icon name="alert" size={17} /><span>{err}</span>
        </div>
      )}
      {msg && (
        <div className="alert alert-success no-print" role="status">
          <Icon name="checkCircle" size={17} /><span>{msg}</span>
        </div>
      )}

      {/* Cabeçalho exclusivo da impressão */}
      <div className="print-header">
        <div className="print-header-brand">
          <BrandMark size={38} />
          <div style={{ textAlign: "left" }}>
            <h1>Hospital Regional de Catolé do Rocha</h1>
            <p>Dr. Américo Maia de Vasconcelos • Secretaria de Estado da Saúde • Governo da Paraíba</p>
          </div>
        </div>
        <p className="print-title">{printTitle}</p>
        <div className="print-meta">
          {tab === "EXTERNOS" ? (
            <span><strong>Abrangência:</strong> Geral — fornecedores e autoridades (fora da contagem de pacientes)</span>
          ) : selectedPatient ? (
            <>
              <span><strong>Paciente:</strong> {selectedPatient.name}</span>
              <span><strong>{docType(selectedPatient.cpf)}:</strong> {maskDocument(selectedPatient.cpf)}</span>
            </>
          ) : (
            <span><strong>Abrangência:</strong> Geral — todos os pacientes</span>
          )}
          <span><strong>Período:</strong> {fmtDate(from)} a {fmtDate(to)}</span>
          <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
          <span><strong>Documento:</strong> uso interno • LGPD</span>
        </div>
      </div>

      {tab === "INDICADORES" && (
        <>
          <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
            <div className="report-meta">
              <span><strong>Abrangência:</strong> {selectedPatient ? `${selectedPatient.name} — ${docType(selectedPatient.cpf)} ${maskDocument(selectedPatient.cpf)}` : "Geral — todos os pacientes"}</span>
              <span><strong>Período selecionado:</strong> {fmtDate(from)} a {fmtDate(to)}</span>
              <span><strong>Acessos:</strong> {stats ? stats.totalAcessos : "—"}</span>
              <span><strong>Acompanhantes:</strong> {stats ? (stats.totalAcompanhantes ?? 0) : "—"}</span>
              <span><strong>Trocas:</strong> {stats ? stats.totalTrocas : "—"}</span>
              <span><strong>Fornecedores:</strong> {stats ? (stats.totalFornecedores ?? 0) : "—"}</span>
              <span><strong>Autoridades:</strong> {stats ? (stats.totalAutoridades ?? 0) : "—"}</span>
              <span><strong>Ocorrências:</strong> {occs.length}</span>
              <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
            </div>
          </div>

          <h2 className="section-title">Indicadores do período{selectedPatient ? " — paciente" : " — geral"}</h2>
          <div className="table-wrap">
            <table className="kpi-table">
              <thead>
                <tr>
                  <th style={{ width: "44%" }}>Nome do indicador</th>
                  <th>Departamento</th>
                  <th>Mês / ano</th>
                  <th>Quantidade</th>
                  <th style={{ width: "18%" }}>% do período</th>
                </tr>
              </thead>
              <tbody>
                {kpis.map(([n, v]) => {
                  const pct = totalRegistros > 0 ? Math.round((Number(v) / totalRegistros) * 100) : 0;
                  return (
                    <tr key={n}>
                      <td>{n}</td>
                      <td>Recepção e Portaria</td>
                      <td className="num">{from.slice(0, 7)}</td>
                      <td className="num"><strong>{v ?? 0}</strong></td>
                      <td>
                        <span className="pct-bar">
                          <span className="pct-track"><span className="pct-fill" style={{ width: `${Math.min(pct, 100)}%` }} /></span>
                          <span className="num">{pct}%</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {!stats && (
                  <tr><td colSpan={5} className="empty">{loading ? "Carregando indicadores..." : "Sem dados para o período."}</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <h2 className="section-title">Ocorrências{selectedPatient ? " do paciente" : ""}</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data / hora</th>
                  <th>Tipo</th>
                  <th>Setor</th>
                  <th>Descrição</th>
                  <th>Providência / escalonamento</th>
                  <th>Registrado por</th>
                </tr>
              </thead>
              <tbody>
                {occs.map((o) => (
                  <tr key={o.id}>
                    <td className="num">{fmtDateTime(o.dateTime)}</td>
                    <td>{label(o.type)}</td>
                    <td>{label(o.sector)}</td>
                    <td>{o.description}</td>
                    <td>{o.actionTaken || "—"}</td>
                    <td>{o.registeredBy || "—"}</td>
                  </tr>
                ))}
                {!occs.length && (
                  <tr>
                    <td colSpan={6} className="empty">
                      {loading ? "Carregando ocorrências..." : `Nenhuma ocorrência registrada no período${selectedPatient ? " para este paciente" : ""}.`}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "PACIENTE_GERAL" && (
        selectedPatient ? (
          !patientReport ? (
            <div className="alert alert-info">
              <Icon name="refresh" size={16} />
              <span>{loading ? "Carregando relatório geral do paciente..." : "Nenhum dado carregado."}</span>
            </div>
          ) : (
            <>
              <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
                <div className="report-meta">
                  <span><strong>Paciente:</strong> {patientReport.patient?.name || "—"}</span>
                  <span><strong>{docType(patientReport.patient?.cpf)}:</strong> {maskDocument(patientReport.patient?.cpf)}</span>
                  <span><strong>Enfermaria / leito:</strong> {patientReport.patient?.ward ? label(patientReport.patient.ward) : "—"}{patientReport.patient?.bed ? ` • Leito ${patientReport.patient.bed}` : ""}</span>
                  <span><strong>Período:</strong> {fmtDate(patientReport.from)} a {fmtDate(patientReport.to)}</span>
                  <span><strong>Acessos:</strong> {patientReport.totalAccesses}</span>
                  <span><strong>Acompanhantes:</strong> {patientReport.totalCompanions} ({patientReport.activeCompanions} ativos)</span>
                  <span><strong>Trocas:</strong> {patientReport.totalSwaps}</span>
                  <span><strong>Ocorrências:</strong> {patientReport.totalOccurrences}</span>
                  <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
                </div>
              </div>
              <PatientReportParts key={patientReport.patient?.cpf} report={patientReport} />
            </>
          )
        ) : (
          <div className="alert alert-info">
            <Icon name="search" size={17} />
            <span>Pesquise e selecione um paciente acima para visualizar o relatório geral dele, separado por partes.</span>
          </div>
        )
      )}

      {tab === "EXTERNOS" && (
        <>
          <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
            <div className="report-meta">
              <span><strong>Relatório:</strong> Fornecedores e autoridades que entraram no período</span>
              <span><strong>Período:</strong> {fmtDate(from)} a {fmtDate(to)}</span>
              <span><strong>Total geral:</strong> {stats ? (stats.totalExternos ?? 0) : "—"}</span>
              <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
            </div>
          </div>

          <h2 className="section-title">Fornecedores e autoridades que entraram no período</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Detalhamento</th>
                  <th style={{ width: "22%" }}>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Fornecedores</strong></td>
                  <td>
                    Empresas (CNPJ): {stats ? (stats.fornecedoresEmpresa ?? 0) : "—"} •{" "}
                    Pessoa física: {stats ? (stats.fornecedoresPessoaFisica ?? 0) : "—"}
                  </td>
                  <td className="num"><strong>{stats ? (stats.totalFornecedores ?? 0) : "—"}</strong></td>
                </tr>
                <tr>
                  <td><strong>Autoridades</strong></td>
                  <td>Cargo / órgão informado no registro de acesso</td>
                  <td className="num"><strong>{stats ? (stats.totalAutoridades ?? 0) : "—"}</strong></td>
                </tr>
                <tr>
                  <td><strong>Total geral</strong></td>
                  <td>Fornecedores + autoridades (fora da contagem de pacientes)</td>
                  <td className="num"><strong>{stats ? (stats.totalExternos ?? 0) : "—"}</strong></td>
                </tr>
                {!stats && (
                  <tr>
                    <td colSpan={3} className="empty">{loading ? "Carregando contagem..." : "Sem dados para o período."}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="alert alert-info no-print" style={{ marginTop: 14 }}>
            <Icon name="info" size={17} />
            <span>Fornecedores e autoridades não são vinculados a pacientes e ficam fora da contagem de pacientes, visitantes e acompanhantes.</span>
          </div>
        </>
      )}

      {isTypeTab && (
        <>
          <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
            <div className="report-meta">
              <span><strong>Relatório:</strong> {tab === "ACOMPANHANTE" ? "Acompanhantes" : `Acessos — ${tabLabel(tab)}`}</span>
              <span><strong>Abrangência:</strong> {selectedPatient ? `${selectedPatient.name} — ${docType(selectedPatient.cpf)} ${maskDocument(selectedPatient.cpf)}` : "Geral — todos os pacientes"}</span>
              <span><strong>Período:</strong> {fmtDate(from)} a {fmtDate(to)}</span>
              <span><strong>Total:</strong> {typeSummary.total}</span>
              {tab === "ACOMPANHANTE" ? (
                <>
                  <span><strong>Ativos:</strong> {typeSummary.inside}</span>
                  <span><strong>Com saída:</strong> {typeSummary.out}</span>
                </>
              ) : (
                <>
                  <span><strong>Dentro:</strong> {typeSummary.inside}</span>
                  <span><strong>Saíram:</strong> {typeSummary.out}</span>
                  <span><strong>Exceções:</strong> {typeSummary.exceptions}</span>
                  <span><strong>Urgências:</strong> {typeSummary.urgency}</span>
                </>
              )}
              <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
            </div>
          </div>

          <h2 className="section-title">
            {tab === "ACOMPANHANTE" ? "Acompanhantes" : `Acessos — ${tabLabel(tab)}`}{selectedPatient ? ` — ${selectedPatient.name}` : " — geral"}
          </h2>

          {tab === "ACOMPANHANTE" ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Acompanhante</th>
                    <th>Paciente</th>
                    <th>Enfermaria / leito</th>
                    <th>Entrada</th>
                    <th>Saída</th>
                    <th>Vínculo</th>
                    <th>Contato</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {typeAccesses.map((c: any) => (
                    <tr key={c.id}>
                      <td>
                        <span className="cell-main">{c.companionName || "—"}</span>
                        {c.companionDocument ? (
                          <div className="cell-sub">{c.companionDocumentType || "CPF"} {c.companionDocument}</div>
                        ) : null}
                      </td>
                      <td>
                        <span className="cell-main">{c.patientName || "—"}</span>
                        {c.patientCpf && <div className="cell-sub">{docType(c.patientCpf)} {maskDocument(c.patientCpf)}</div>}
                      </td>
                      <td>{label(c.ward)}{c.bed ? ` • ${c.bed}` : ""}</td>
                      <td className="num">{fmtDateTime(c.entryTime)}</td>
                      <td className="num">{fmtDateTime(c.exitTime)}</td>
                      <td>{c.relationship || "—"}</td>
                      <td>{c.contact || "—"}</td>
                      <td><span className={"badge " + (c.active ? "green" : "gray")}>{c.active ? "Ativo" : "Saída registrada"}</span></td>
                    </tr>
                  ))}
                  {!typeAccesses.length && (
                    <tr>
                      <td colSpan={8} className="empty">
                        {loading
                          ? "Carregando acompanhantes..."
                          : `Nenhum acompanhante registrado no período${selectedPatient ? " para este paciente" : ""}.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Documento</th>
                    <th>Paciente</th>
                    <th>Setor / leito</th>
                    <th>Entrada</th>
                    <th>Saída</th>
                    <th>Exceção</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {typeAccesses.map((a) => (
                    <tr key={a.id}>
                      <td><span className="cell-main">{a.personName}</span></td>
                      <td>{a.document || "—"}</td>
                      <td>{a.patientName || "—"}</td>
                      <td>{label(a.sector)}{a.bed ? ` • ${a.bed}` : ""}</td>
                      <td className="num">{fmtDateTime(a.entryTime)}</td>
                      <td className="num">{fmtDateTime(a.exitTime)}</td>
                      <td>{a.exceptionCase ? label(a.authorizedBy) : "—"}</td>
                      <td><span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span></td>
                    </tr>
                  ))}
                  {!typeAccesses.length && (
                    <tr>
                      <td colSpan={8} className="empty">
                        {loading
                          ? "Carregando acessos..."
                          : `Nenhum acesso do tipo ${label(tab)} registrado no período${selectedPatient ? " para este paciente" : ""}.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === "VISITAS" && (
        <>
          {selectedPatient ? (
            !patientReport ? (
              <div className="alert alert-info">
                <Icon name="refresh" size={16} />
                <span>{loading ? "Carregando relatório do paciente..." : "Nenhum dado carregado."}</span>
              </div>
            ) : (
              <>
                <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
                  <div className="report-meta">
                    <span><strong>Paciente:</strong> {patientReport.patient?.name}</span>
                    <span><strong>{docType(patientReport.patient?.cpf)}:</strong> {maskDocument(patientReport.patient?.cpf)}</span>
                    <span><strong>Período:</strong> {fmtDate(patientReport.from)} a {fmtDate(patientReport.to)}</span>
                    <span><strong>Visitas:</strong> {patientVisits.length}</span>
                    <span><strong>Trocas:</strong> {patientReport.totalSwaps}</span>
                    <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
                  </div>
                </div>

                <h2 className="section-title">Visitas ao paciente</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Visitante</th>
                        <th>Documento</th>
                        <th>Setor / leito</th>
                        <th>Entrada</th>
                        <th>Saída</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientVisits.map((a: any) => (
                        <tr key={a.id}>
                          <td><span className="cell-main">{a.personName}</span></td>
                          <td>{a.document || "—"}</td>
                          <td>{label(a.sector)}{a.bed ? ` • ${a.bed}` : ""}</td>
                          <td className="num">{fmtDateTime(a.entryTime)}</td>
                          <td className="num">{fmtDateTime(a.exitTime)}</td>
                          <td><span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span></td>
                        </tr>
                      ))}
                      {!patientVisits.length && <tr><td colSpan={6} className="empty">Nenhuma visita registrada para o paciente no período.</td></tr>}
                    </tbody>
                  </table>
                </div>

                <h2 className="section-title">Trocas de acompanhantes</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Setor / leito</th>
                        <th>Quem sai</th>
                        <th>Quem entra</th>
                        <th>Nº</th>
                        <th>Horário do registro</th>
                        <th>Janela</th>
                        <th>Exceção</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientReport.swaps?.map((s: any) => (
                        <tr key={s.id}>
                          <td>{label(s.ward)}{s.bed ? ` • ${s.bed}` : ""}</td>
                          <td>{s.outgoingCompanion || "—"}</td>
                          <td>
                            {s.incomingCompanion}
                            {s.incomingDocument && (
                              <div className="cell-sub">{s.incomingDocumentType || "CPF"} {s.incomingDocument}</div>
                            )}
                          </td>
                          <td className="num">{s.swapNumber ?? "—"}</td>
                          <td className="num">{fmtDateTime(s.swapTime)}</td>
                          <td><span className={"badge " + (s.swapWindow === "EXCECAO" ? "red" : s.swapWindow === "NOITE_18_20" ? "navy" : "gold")}>{label(s.swapWindow)}</span></td>
                          <td>{s.exceptionCase ? label(s.authorizedBy) : "—"}</td>
                        </tr>
                      ))}
                      {!patientReport.swaps?.length && <tr><td colSpan={7} className="empty">Nenhuma troca registrada para o paciente no período.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </>
            )
          ) : (
            <>
              <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
                <div className="report-meta">
                  <span><strong>Abrangência:</strong> Geral — todos os pacientes</span>
                  <span><strong>Período:</strong> {fmtDate(from)} a {fmtDate(to)}</span>
                  <span><strong>Visitas:</strong> {loading ? "—" : generalVisits.length}</span>
                  <span><strong>Trocas:</strong> {loading ? "—" : generalSwaps.length}</span>
                  <span><strong>Emitido em:</strong> {generatedAt ? fmtDateTime(generatedAt) : "—"}</span>
                </div>
              </div>

              <h2 className="section-title">Visitas registradas no período</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Visitante</th>
                      <th>Documento</th>
                      <th>Paciente</th>
                      <th>Setor / leito</th>
                      <th>Entrada</th>
                      <th>Saída</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generalVisits.map((a: any) => (
                      <tr key={a.id}>
                        <td><span className="cell-main">{a.personName}</span></td>
                        <td>{a.document || "—"}</td>
                        <td>{a.patientName || "—"}</td>
                        <td>{label(a.sector)}{a.bed ? ` • ${a.bed}` : ""}</td>
                        <td className="num">{fmtDateTime(a.entryTime)}</td>
                        <td className="num">{fmtDateTime(a.exitTime)}</td>
                        <td><span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span></td>
                      </tr>
                    ))}
                    {!generalVisits.length && (
                      <tr>
                        <td colSpan={7} className="empty">
                          {loading ? "Carregando visitas..." : "Nenhuma visita registrada no período."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <h2 className="section-title">Trocas de acompanhantes no período</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Setor / leito</th>
                      <th>Quem sai</th>
                      <th>Quem entra</th>
                      <th>Nº</th>
                      <th>Horário do registro</th>
                      <th>Janela</th>
                      <th>Exceção</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generalSwaps.map((s: any) => (
                      <tr key={s.id}>
                        <td>
                          <span className="cell-main">{s.patientName || "—"}</span>
                          {s.patientCpf && <div className="cell-sub">{docType(s.patientCpf)} {maskDocument(s.patientCpf)}</div>}
                        </td>
                        <td>{label(s.ward)}{s.bed ? ` • ${s.bed}` : ""}</td>
                        <td>{s.outgoingCompanion || "—"}</td>
                        <td>
                          {s.incomingCompanion}
                          {s.incomingDocument && (
                            <div className="cell-sub">{s.incomingDocumentType || "CPF"} {s.incomingDocument}</div>
                          )}
                        </td>
                        <td className="num">{s.swapNumber ?? "—"}</td>
                        <td className="num">{fmtDateTime(s.swapTime)}</td>
                        <td><span className={"badge " + (s.swapWindow === "EXCECAO" ? "red" : s.swapWindow === "NOITE_18_20" ? "navy" : "gold")}>{label(s.swapWindow)}</span></td>
                        <td>{s.exceptionCase ? label(s.authorizedBy) : "—"}</td>
                      </tr>
                    ))}
                    {!generalSwaps.length && (
                      <tr>
                        <td colSpan={8} className="empty">
                          {loading ? "Carregando trocas..." : "Nenhuma troca registrada no período."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      <div className="no-print" style={{ marginTop: 28 }}>
        <div className="section-head">
          <h2 className="section-title">Relatórios salvos para impressão posterior</h2>
          <span className="section-meta">Armazenados neste navegador</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Relatório</th>
                <th>Paciente / abrangência</th>
                <th>Período</th>
                <th>Salvo em</th>
                <th>Resumo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {saved.map((s) => (
                <tr key={s.id}>
                  <td><span className="cell-main">{tabLabel((s.tab || "INDICADORES") as ReportTab)}</span></td>
                  <td>
                    {s.patient ? (
                      <>
                        <span className="cell-main">{s.patient.name || "Sem nome"}</span>
                        <div className="cell-sub">{docType(s.patient.cpf)} {maskDocument(s.patient.cpf)}</div>
                      </>
                    ) : (
                      <span className="muted">Geral</span>
                    )}
                  </td>
                  <td><span className="cell-main">{fmtDate(s.from)} a {fmtDate(s.to)}</span></td>
                  <td className="num">{fmtDateTime(s.created)}</td>
                  <td>{s.summary || (s.stats ? `${s.stats.totalAcessos} acessos • ${s.stats.totalTrocas} trocas • ${s.stats.ocorrenciasConflito} conflitos` : "—")}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <button className="btn btn-light btn-sm" onClick={() => loadSnapshot(s)}>
                      <Icon name="report" size={14} />
                      Reabrir
                    </button>{" "}
                    <button className="btn btn-light btn-sm" onClick={() => removeSnapshot(s.id)} aria-label="Remover relatório salvo">
                      <Icon name="x" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {!saved.length && (
                <tr>
                  <td colSpan={6} className="empty">
                    Nenhum relatório salvo neste navegador.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
