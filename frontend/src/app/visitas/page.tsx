"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import CpfPatientInput from "@/components/CpfPatientInput";
import PatientInfoBox from "@/components/PatientInfoBox";
import { api, docType, fmtDateTime, label, maskDocument, monthStartISO, onlyDigits, patientDocComplete, todayISO } from "@/lib/api";

const visitBlank = {
  personName: "", document: "", patientCpf: "", patientName: "",
  sector: "CLINICA_MEDICA", bed: "", registeredBy: "",
  urgency: false, exceptionCase: false, authorizedBy: "NAO_APLICAVEL", exceptionReason: "", notes: "",
};
const occBlank = { patientCpf: "", sector: "CLINICA_MEDICA", type: "CONFLITO", description: "", peopleInvolved: "", actionTaken: "", registeredBy: "" };

const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];
const AUTHORIZERS = ["NAO_APLICAVEL", "DIRECAO_GERAL", "DIRECAO_TECNICA", "JURIDICO", "EQUIPE_MEDICA_PLANTONISTA", "SERVICO_SOCIAL"];
const VISIT_TIMES = [
  ["Visitas em enfermarias", "14h às 15h e 19h às 20h"],
  ["Visitas em UTI", "15h às 15h30"],
];

function docErrorMessage(type: "CPF" | "CNS", who = "do paciente") {
  return type === "CNS"
    ? `CNS incompleto: informe os 15 números do Cartão Nacional de Saúde ${who}.`
    : `CPF incompleto: informe os 11 números do CPF ${who}.`;
}

export default function VisitasPage() {
  const [visits, setVisits] = useState<any[]>([]);
  const [occs, setOccs] = useState<any[]>([]);
  const [vf, setVf] = useState<any>({ ...visitBlank });
  const [of, setOf] = useState<any>({ ...occBlank });
  const [visitDocType, setVisitDocType] = useState<"CPF" | "CNS">("CPF");
  const [occDocType, setOccDocType] = useState<"CPF" | "CNS">("CPF");
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [savingVisit, setSavingVisit] = useState(false);
  const [savingOcc, setSavingOcc] = useState(false);
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [patientNotFound, setPatientNotFound] = useState("");

  const loadVisits = useCallback(() => {
    api
      .get(`/access?from=${from}&to=${to}&type=VISITANTE`)
      .then((v) => setVisits(Array.isArray(v) ? v : []))
      .catch((e) => { setVisits([]); setErr(e.message); });
  }, [from, to]);

  const loadOccs = useCallback(() => {
    api
      .get(`/occurrences?from=${from}&to=${to}`)
      .then((o) => setOccs(Array.isArray(o) ? o : []))
      .catch((e) => setErr(e.message));
  }, [from, to]);

  useEffect(() => { loadVisits(); }, [loadVisits]);
  useEffect(() => { loadOccs(); }, [loadOccs]);

  function setVisit(k: string, v: any) {
    setVf((f: any) => ({ ...f, [k]: v }));
  }

  function clearPatientLookup() {
    setPatientInfo(null);
    setPatientNotFound("");
  }

  function handleVisitPatientChange(v: string) {
    setVf((f: any) => ({ ...f, patientCpf: v, patientName: "" }));
    clearPatientLookup();
  }

  function handleVisitPatientFound(p: any) {
    setPatientInfo(p);
    setPatientNotFound("");
    setVf((f: any) => ({
      ...f,
      patientCpf: maskDocument(p.cpf),
      patientName: p.name || "",
      sector: p.ward || f.sector,
      bed: p.bed ?? f.bed,
    }));
  }

  function handleVisitPatientNotFound(document: string) {
    setPatientInfo(null);
    setPatientNotFound(document);
  }

  async function saveVisit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    if (!patientDocComplete(vf.patientCpf, visitDocType)) {
      setErr(docErrorMessage(visitDocType, "do paciente visitado"));
      return;
    }
    setSavingVisit(true);
    try {
      const saved: any = await api.post("/access", {
        ...vf,
        personType: "VISITANTE",
        patientCpf: onlyDigits(vf.patientCpf),
      });
      setMsg(`Visita registrada com sucesso. Protocolo ${saved?.badgeNumber || "gerado pelo sistema"}.`);
      setVf({ ...visitBlank });
      setVisitDocType("CPF");
      clearPatientLookup();
      loadVisits();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSavingVisit(false);
    }
  }

  async function checkoutVisit(id: number) {
    setErr("");
    try {
      await api.put(`/access/${id}/exit`);
      setMsg("Saída da visita registrada e credencial baixada.");
      loadVisits();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function removeVisit(a: any) {
    const ok = window.confirm(
      `Excluir a visita de ${a.personName || "—"}${a.patientName ? ` ao paciente ${a.patientName}` : ""}? Esta ação não pode ser desfeita.`
    );
    if (!ok) return;
    setErr(""); setMsg("");
    try {
      await api.del(`/access/${a.id}`);
      setMsg("Visita excluída.");
      loadVisits();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function saveOcc(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    if (of.patientCpf && !patientDocComplete(of.patientCpf, occDocType)) {
      setErr(docErrorMessage(occDocType));
      return;
    }
    setSavingOcc(true);
    try {
      await api.post("/occurrences", { ...of, patientCpf: of.patientCpf ? onlyDigits(of.patientCpf) : "" });
      setMsg("Ocorrência registrada e disponível para encaminhamento.");
      setOf({ ...occBlank });
      setOccDocType("CPF");
      loadOccs();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSavingOcc(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">Operação • Visitas e ocorrências</div>
          <h1 className="page-title">Visitas</h1>
        </div>
      </div>

      {err && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={17} /><span>{err}</span>
        </div>
      )}
      {msg && (
        <div className="alert alert-success" role="status">
          <Icon name="checkCircle" size={17} /><span>{msg}</span>
        </div>
      )}

      <div className="split">
        <section className="card card-pad">
          <h2 className="section-title" style={{ marginTop: 0 }}>Registrar visita</h2>
          <form onSubmit={saveVisit}>
            <h3 className="form-section-title">Visitante</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="vi-name">Nome completo do visitante</label>
                <input
                  id="vi-name"
                  value={vf.personName}
                  onChange={(e) => setVisit("personName", e.target.value)}
                  placeholder="Nome de quem está visitando"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="vi-doc">Documento do visitante</label>
                <input
                  id="vi-doc"
                  value={vf.document}
                  onChange={(e) => setVisit("document", e.target.value)}
                  placeholder="RG, CPF ou outro"
                />
              </div>
            </div>

            <h3 className="form-section-title">Paciente visitado</h3>
            <div className="grid-form">
              <CpfPatientInput
                id="vi-pcpf"
                value={vf.patientCpf}
                onChange={handleVisitPatientChange}
                onDocTypeChange={setVisitDocType}
                onFound={handleVisitPatientFound}
                onNotFound={handleVisitPatientNotFound}
                required
              />
              <div className="field">
                <label htmlFor="vi-patient">Paciente</label>
                <input
                  id="vi-patient"
                  value={vf.patientName}
                  onChange={(e) => setVisit("patientName", e.target.value)}
                  placeholder={patientInfo ? "" : "Nome do paciente visitado"}
                  readOnly={!!patientInfo}
                  required
                />
                {patientInfo && <div className="field-hint">Preenchido automaticamente pelo cadastro. Use “Editar paciente” para alterar.</div>}
              </div>
              {patientNotFound && !patientInfo && (
                <div className="span-2 alert alert-info" style={{ margin: 0 }}>
                  <Icon name="info" size={16} />
                  <span>
                    Paciente não cadastrado para {docType(patientNotFound)} {maskDocument(patientNotFound)}. Informe o nome acima; o cadastro será criado automaticamente ao registrar a visita.
                  </span>
                </div>
              )}
              {patientInfo && (
                <div className="span-2">
                  <PatientInfoBox
                    patient={patientInfo}
                    onUpdated={(saved) => {
                      setPatientInfo(saved);
                      setVf((f: any) => ({
                        ...f,
                        patientName: saved.name || "",
                        sector: saved.ward || f.sector,
                        bed: saved.bed ?? f.bed,
                      }));
                    }}
                    onMessage={setMsg}
                    onError={setErr}
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="vi-sector">Enfermaria / setor</label>
                <select id="vi-sector" value={vf.sector} onChange={(e) => setVisit("sector", e.target.value)}>
                  {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
                {patientInfo && <div className="field-hint">Preenchido pelo cadastro do paciente.</div>}
              </div>
              <div className="field">
                <label htmlFor="vi-bed">Leito</label>
                <input id="vi-bed" value={vf.bed} onChange={(e) => setVisit("bed", e.target.value)} placeholder="Ex.: 12" />
                {patientInfo && <div className="field-hint">Preenchido pelo cadastro do paciente.</div>}
              </div>
            </div>

            <h3 className="form-section-title">Credencial</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="vi-badge">Credencial / protocolo do sistema</label>
                <input id="vi-badge" value="" readOnly placeholder="Gerado automaticamente ao registrar" />
                <div className="field-hint">O sistema gera o número de protocolo; não é necessário digitar.</div>
              </div>
              <div className="field">
                <label htmlFor="vi-reg">Registrado por</label>
                <input id="vi-reg" value={vf.registeredBy} onChange={(e) => setVisit("registeredBy", e.target.value)} placeholder="Profissional da portaria/recepção" />
              </div>
            </div>

            <h3 className="form-section-title">Condições especiais</h3>
            <label className="checkbox">
              <input type="checkbox" checked={vf.urgency} onChange={(e) => setVisit("urgency", e.target.checked)} />
              <span style={{ fontWeight: 500, fontSize: 13 }}>Urgência assistencial — assistência imediata prevalece sobre a regra administrativa</span>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={vf.exceptionCase} onChange={(e) => setVisit("exceptionCase", e.target.checked)} />
              <span style={{ fontWeight: 500, fontSize: 13 }}>Exceção autorizada — fora da regra ou do horário institucional</span>
            </label>
            {vf.exceptionCase && (
              <div className="grid-form" style={{ marginTop: 4 }}>
                <div className="field">
                  <label htmlFor="vi-auth">Responsável pela autorização</label>
                  <select id="vi-auth" value={vf.authorizedBy} onChange={(e) => setVisit("authorizedBy", e.target.value)}>
                    {AUTHORIZERS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="vi-reason">Motivo da exceção</label>
                  <input id="vi-reason" value={vf.exceptionReason} onChange={(e) => setVisit("exceptionReason", e.target.value)} placeholder="Motivo e base da autorização" />
                </div>
              </div>
            )}
            <div className="field" style={{ marginTop: 14 }}>
              <label htmlFor="vi-notes">Observações</label>
              <textarea id="vi-notes" value={vf.notes} onChange={(e) => setVisit("notes", e.target.value)} placeholder="Informações relevantes para a segurança do acesso" />
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={savingVisit}>
                <Icon name="calendar" size={16} />
                {savingVisit ? "Registrando..." : "Registrar visita"}
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={() => { setVf({ ...visitBlank }); setVisitDocType("CPF"); clearPatientLookup(); }}
              >
                Limpar
              </button>
            </div>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <section className="card card-pad">
            <h2 className="section-title" style={{ marginTop: 0 }}>Horários de visita</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {VISIT_TIMES.map(([t, h]) => (
                <div className="hour-chip" key={t}>
                  <Icon name="clock" size={17} />
                  <div>
                    <strong>{t}</strong>
                    <span>{h}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">Visitas registradas</h2>
        <div className="actions">
          <label className="filter-label-inline">De <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="filter-label-inline">Até <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      </div>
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visits.map((a) => (
              <tr key={a.id}>
                <td>
                  <span className="cell-main">{a.personName}</span>
                  {(a.badgeNumber || a.registeredBy) && (
                    <div className="cell-sub">
                      {[a.badgeNumber ? `Protocolo ${a.badgeNumber}` : null, a.registeredBy].filter(Boolean).join(" • ")}
                    </div>
                  )}
                </td>
                <td>{a.document || <span className="muted">—</span>}</td>
                <td>
                  <span className="cell-main">{a.patientName || "—"}</span>
                  {a.patientCpf && <div className="cell-sub">{docType(a.patientCpf)} {maskDocument(a.patientCpf)}</div>}
                </td>
                <td>{label(a.sector)}{a.bed ? <div className="cell-sub">Leito {a.bed}</div> : null}</td>
                <td className="num">{fmtDateTime(a.entryTime)}</td>
                <td className="num">{fmtDateTime(a.exitTime)}</td>
                <td>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    <span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span>
                    {a.urgency && <span className="badge gold">Urgência</span>}
                    {a.exceptionCase && <span className="badge red">Exceção · {label(a.authorizedBy)}</span>}
                  </div>
                </td>
                <td style={{ textAlign: "right" }}>
                  <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {a.status === "DENTRO" && (
                      <button className="btn btn-light btn-sm" type="button" onClick={() => checkoutVisit(a.id)}>
                        <Icon name="check" size={14} />
                        Registrar saída
                      </button>
                    )}
                    <button
                      className="btn btn-danger-outline btn-sm"
                      type="button"
                      onClick={() => removeVisit(a)}
                      title="Excluir visita"
                      aria-label={`Excluir visita de ${a.personName || ""}`}
                    >
                      <Icon name="trash" size={14} />
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!visits.length && (
              <tr>
                <td colSpan={8} className="empty">Nenhuma visita registrada no período selecionado.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Registrar ocorrência</h2>
      <section className="card card-pad">
        <form onSubmit={saveOcc}>
          <div className="grid-form">
            <CpfPatientInput
              id="oc-pcpf"
              value={of.patientCpf}
              onChange={(v) => setOf({ ...of, patientCpf: v })}
              onDocTypeChange={setOccDocType}
            />
            <div className="field">
              <label htmlFor="oc-type">Tipo de ocorrência</label>
              <select id="oc-type" value={of.type} onChange={(e) => setOf({ ...of, type: e.target.value })}>
                {["CONFLITO", "FALHA_CREDENCIAL", "QUEIXA_PRIVACIDADE", "OUTRO"].map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="oc-sector">Setor</label>
              <select id="oc-sector" value={of.sector} onChange={(e) => setOf({ ...of, sector: e.target.value })}>
                {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
            <div className="field span-2">
              <label htmlFor="oc-desc">Descrição objetiva</label>
              <textarea id="oc-desc" value={of.description} onChange={(e) => setOf({ ...of, description: e.target.value })} required placeholder="O que aconteceu, quando e onde" />
            </div>
            <div className="field">
              <label htmlFor="oc-people">Pessoas envolvidas</label>
              <input id="oc-people" value={of.peopleInvolved} onChange={(e) => setOf({ ...of, peopleInvolved: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="oc-reg">Registrado por</label>
              <input id="oc-reg" value={of.registeredBy} onChange={(e) => setOf({ ...of, registeredBy: e.target.value })} />
            </div>
            <div className="field span-2">
              <label htmlFor="oc-action">Providência adotada / escalonamento</label>
              <textarea id="oc-action" value={of.actionTaken} onChange={(e) => setOf({ ...of, actionTaken: e.target.value })} placeholder="Ex.: comunicado Serviço Social e setor responsável" />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-dark" type="submit" disabled={savingOcc}>
              <Icon name="alert" size={16} />
              {savingOcc ? "Registrando..." : "Registrar ocorrência"}
            </button>
            <button className="btn btn-light" type="button" onClick={() => { setOf({ ...occBlank }); setOccDocType("CPF"); }}>Limpar</button>
          </div>
        </form>
      </section>

      <h2 className="section-title">Ocorrências registradas</h2>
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
                <td><span className="badge gold">{label(o.type)}</span></td>
                <td>{label(o.sector)}</td>
                <td style={{ maxWidth: 320 }}>{o.description}</td>
                <td style={{ maxWidth: 260 }}>{o.actionTaken || <span className="muted">—</span>}</td>
                <td>{o.registeredBy || <span className="muted">—</span>}</td>
              </tr>
            ))}
            {!occs.length && (
              <tr>
                <td colSpan={6} className="empty">Nenhuma ocorrência registrada no período selecionado.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
