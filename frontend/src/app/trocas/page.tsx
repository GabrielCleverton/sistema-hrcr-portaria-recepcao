"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import CpfPatientInput from "@/components/CpfPatientInput";
import PatientInfoBox from "@/components/PatientInfoBox";
import { api, docType, fmtDateTime, label, maskCpf, maskDocument, monthStartISO, onlyDigits, patientDocComplete, todayISO } from "@/lib/api";

const swapBlank = {
  patientName: "", patientCpf: "", ward: "CLINICA_MEDICA", bed: "", outgoingCompanion: "", incomingCompanion: "",
  incomingDocument: "", incomingDocumentType: "CPF", incomingContact: "", swapWindow: "MANHA_07_09",
  exceptionCase: false, authorizedBy: "NAO_APLICAVEL", reason: "", notes: "",
};

const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];
const AUTHORIZERS = ["NAO_APLICAVEL", "DIRECAO_GERAL", "DIRECAO_TECNICA", "JURIDICO", "EQUIPE_MEDICA_PLANTONISTA", "SERVICO_SOCIAL"];
const WINDOWS = ["MANHA_07_09", "NOITE_18_20", "EXCECAO"];

function docErrorMessage(type: "CPF" | "CNS") {
  return type === "CNS"
    ? "CNS incompleto: informe os 15 números do Cartão Nacional de Saúde do paciente."
    : "CPF incompleto: informe os 11 números do CPF do paciente.";
}

export default function TrocasPage() {
  const [swaps, setSwaps] = useState<any[]>([]);
  const [sf, setSf] = useState<any>({ ...swapBlank });
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [savingSwap, setSavingSwap] = useState(false);
  const [picked, setPicked] = useState<{ cpf: string; name: string } | null>(null);
  const [activePatient, setActivePatient] = useState<{ cpf: string; name: string } | null>(null);
  const [nextNumber, setNextNumber] = useState<number | null>(null);
  const [patientDocType, setPatientDocType] = useState<"CPF" | "CNS">("CPF");
  const [patientInfo, setPatientInfo] = useState<any>(null);

  const loadSwaps = useCallback(() => {
    const cpf = activePatient?.cpf;
    if (!cpf) {
      setSwaps([]);
      return Promise.resolve();
    }
    return api
      .get(`/swaps?from=${from}&to=${to}&patientCpf=${cpf}`)
      .then((s) => setSwaps(Array.isArray(s) ? s : []))
      .catch((e) => { setSwaps([]); setErr(e.message); });
  }, [activePatient, from, to]);
  useEffect(() => { loadSwaps(); }, [loadSwaps]);

  /** Define o paciente do formulário: carrega nº da próxima troca e último acompanhante registrado. */
  const applyPatient = useCallback(async (document: string, name: string) => {
    const digits = onlyDigits(document);
    setPatientDocType(digits.length === 15 ? "CNS" : "CPF");
    setActivePatient({ cpf: digits, name });
    setSf((f: any) => ({ ...f, patientName: name || f.patientName }));
    try {
      const [nn, latest] = await Promise.all([
        api.get(`/swaps/next-number?patientCpf=${digits}`),
        api.get(`/companions/latest?patientCpf=${digits}`).catch(() => null),
      ]);
      setNextNumber(nn?.next ?? 1);
      const last = latest && latest.companionName ? String(latest.companionName) : "";
      if (last) setSf((f: any) => ({ ...f, outgoingCompanion: last }));
    } catch {
      // Mantém o formulário utilizável mesmo se a consulta auxiliar falhar.
    }
  }, []);

  // Paciente escolhido na busca da tela Pacientes: pré-preenche a troca.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cpf = onlyDigits(params.get("patientCpf") || "");
    const name = params.get("patientName") || "";
    if (!(cpf.length === 11 || cpf.length === 15)) return;
    setPatientDocType(cpf.length === 15 ? "CNS" : "CPF");
    setSf((f: any) => ({ ...f, patientCpf: maskDocument(cpf), patientName: name }));
    setPicked({ cpf, name });
    api.get(`/patients/${cpf}`)
      .then((p: any) => {
        const n = p?.name || name;
        setPicked({ cpf, name: n });
        setSf((f: any) => ({
          ...f,
          patientName: n || f.patientName,
          ward: p?.ward || f.ward,
          bed: p?.bed ?? f.bed,
        }));
        setPatientInfo(p);
        applyPatient(cpf, n);
      })
      .catch(() => applyPatient(cpf, name));
  }, [applyPatient]);

  function changeWindow(v: string) {
    setSf((f: any) => ({
      ...f,
      swapWindow: v,
      exceptionCase: v === "EXCECAO",
      authorizedBy: v === "EXCECAO" ? (f.authorizedBy === "NAO_APLICAVEL" ? "SERVICO_SOCIAL" : f.authorizedBy) : "NAO_APLICAVEL",
    }));
  }

  function changeIncomingDocType(type: string) {
    setSf((f: any) => ({
      ...f,
      incomingDocumentType: type,
      incomingDocument: type === "CPF" ? maskCpf(f.incomingDocument) : f.incomingDocument,
    }));
  }

  function clearSwapForm() {
    setSf({ ...swapBlank });
    setPatientDocType("CPF");
    setPatientInfo(null);
    setActivePatient(null);
    setNextNumber(null);
    setPicked(null);
    setSwaps([]);
  }

  async function saveSwap(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setMsg("");
    if (!patientDocComplete(sf.patientCpf, patientDocType)) {
      setErr(docErrorMessage(patientDocType));
      return;
    }
    const patientCpf = onlyDigits(sf.patientCpf);
    const patientName = String(sf.patientName || "").trim();
    if (!patientName) {
      setErr("Informe o nome do paciente.");
      return;
    }
    setSavingSwap(true);
    try {
      const incomingName = sf.incomingCompanion.trim();
      const payload = {
        ...sf,
        patientCpf,
        patientName,
        incomingCompanion: incomingName,
        incomingDocument: sf.incomingDocumentType === "CPF" ? onlyDigits(sf.incomingDocument) : String(sf.incomingDocument || "").trim(),
      };
      const saved: any = await api.post("/swaps", payload);
      setMsg(`Troca nº ${saved?.swapNumber ?? nextNumber ?? ""} registrada para ${patientName} e contabilizada na janela selecionada.`);
      // Mantém o paciente e o setor/leito; o próximo "quem sai" é o acompanhante que acabou de entrar.
      setSf((f: any) => ({
        ...f,
        outgoingCompanion: incomingName,
        incomingCompanion: "", incomingDocument: "", incomingContact: "",
        exceptionCase: false, authorizedBy: "NAO_APLICAVEL", reason: "", notes: "",
      }));
      setActivePatient((prev) => (prev?.cpf === patientCpf ? prev : { cpf: patientCpf, name: patientName }));
      try {
        const updated = await api.get(`/swaps?from=${from}&to=${to}&patientCpf=${patientCpf}`);
        setSwaps(Array.isArray(updated) ? updated : []);
      } catch {
        // O efeito de carregamento assume a atualização da lista.
      }
      try {
        const nn: any = await api.get(`/swaps/next-number?patientCpf=${patientCpf}`);
        setNextNumber(nn?.next ?? ((saved?.swapNumber ?? 0) + 1));
      } catch {
        setNextNumber((saved?.swapNumber ?? 0) + 1);
      }
    } catch (e: any) { setErr(e.message); } finally { setSavingSwap(false); }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">Operação • Trocas de acompanhantes</div>
          <h1 className="page-title">Trocas de acompanhantes</h1>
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
      {picked && (
        <div className="alert alert-info no-print" role="status">
          <Icon name="user" size={17} />
          <span>
            Paciente selecionado na busca: <strong>{picked.name || "—"}</strong>
            {picked.cpf ? ` • ${docType(picked.cpf)} ${maskDocument(picked.cpf)}` : ""}. Os dados já foram preenchidos no formulário de troca abaixo.
          </span>
        </div>
      )}

      <div className="split">
        <section className="card card-pad">
          <h2 className="section-title" style={{ marginTop: 0 }}>Registrar troca de acompanhante</h2>
          <form onSubmit={saveSwap}>
            <h3 className="form-section-title">Paciente e local</h3>
            <div className="grid-form">
              <CpfPatientInput
                id="sw-pcpf"
                value={sf.patientCpf}
                onChange={(v) => {
                  setSf((f: any) => ({ ...f, patientCpf: v }));
                  const digits = onlyDigits(v);
                  setPatientInfo((prev: any) => (prev && onlyDigits(prev.cpf) === digits ? prev : null));
                  if (digits !== activePatient?.cpf) {
                    setActivePatient(null);
                    setNextNumber(null);
                  }
                }}
                onDocTypeChange={setPatientDocType}
                onFound={(p) => {
                  const digits = onlyDigits(p.cpf);
                  setPatientInfo(p);
                  setSf((f: any) => ({
                    ...f,
                    patientName: p.name || f.patientName,
                    ward: p.ward || f.ward,
                    bed: p.bed ?? f.bed,
                  }));
                  applyPatient(digits, p.name || "");
                }}
                required
              />
              <div className="field">
                <label htmlFor="sw-patient">Paciente</label>
                <input id="sw-patient" value={sf.patientName} onChange={(e) => setSf({ ...sf, patientName: e.target.value })} placeholder="Nome do paciente" required />
              </div>
              <div className="field">
                <label htmlFor="sw-num">Nº da troca (automático)</label>
                <input id="sw-num" value={nextNumber ?? ""} readOnly placeholder="Preencha o paciente" />
              </div>
              <div className="field">
                <label htmlFor="sw-ward">Enfermaria / setor</label>
                <select id="sw-ward" value={sf.ward} onChange={(e) => setSf({ ...sf, ward: e.target.value })}>
                  {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
                {patientInfo && <div className="field-hint">Preenchido pelo cadastro do paciente.</div>}
              </div>
              <div className="field">
                <label htmlFor="sw-bed">Leito</label>
                <input id="sw-bed" value={sf.bed} onChange={(e) => setSf({ ...sf, bed: e.target.value })} />
                {patientInfo && <div className="field-hint">Preenchido pelo cadastro do paciente.</div>}
              </div>
              {patientInfo && (
                <div className="span-2">
                  <PatientInfoBox
                    patient={patientInfo}
                    onUpdated={(saved) => {
                      setPatientInfo(saved);
                      setSf((f: any) => ({
                        ...f,
                        patientName: saved.name || "",
                        ward: saved.ward || f.ward,
                        bed: saved.bed ?? f.bed,
                      }));
                      setActivePatient((prev) => (prev ? { ...prev, name: saved.name || prev.name } : prev));
                      setPicked((prev) => (prev ? { ...prev, name: saved.name || prev.name } : prev));
                    }}
                    onMessage={setMsg}
                    onError={setErr}
                  />
                </div>
              )}
            </div>

            <h3 className="form-section-title">Acompanhantes</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="sw-out">Acompanhante que sai</label>
                <input
                  id="sw-out"
                  value={sf.outgoingCompanion}
                  onChange={(e) => setSf({ ...sf, outgoingCompanion: e.target.value })}
                  placeholder="Último acompanhante registrado do paciente"
                />
              </div>
              <div className="field">
                <label htmlFor="sw-in">Acompanhante que entra</label>
                <input id="sw-in" value={sf.incomingCompanion} onChange={(e) => setSf({ ...sf, incomingCompanion: e.target.value })} required />
              </div>
              <div className="field span-2">
                <label htmlFor="sw-doc">Documento do acompanhante que entra (CPF ou RG)</label>
                <div style={{ display: "flex", gap: 8, marginBottom: 8, maxWidth: 320 }}>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={sf.incomingDocumentType === "CPF"}
                      onChange={() => changeIncomingDocType("CPF")}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>CPF</span>
                  </label>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={sf.incomingDocumentType === "RG"}
                      onChange={() => changeIncomingDocType("RG")}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>RG</span>
                  </label>
                </div>
                <input
                  id="sw-doc"
                  value={sf.incomingDocument}
                  onChange={(e) => setSf({
                    ...sf,
                    incomingDocument: sf.incomingDocumentType === "CPF" ? maskCpf(e.target.value) : e.target.value,
                  })}
                  placeholder={sf.incomingDocumentType === "CPF" ? "000.000.000-00" : "Número do RG"}
                  inputMode={sf.incomingDocumentType === "CPF" ? "numeric" : undefined}
                />
              </div>
              <div className="field">
                <label htmlFor="sw-contact">Contato</label>
                <input id="sw-contact" value={sf.incomingContact} onChange={(e) => setSf({ ...sf, incomingContact: e.target.value })} placeholder="Telefone com DDD" />
              </div>
            </div>

            <h3 className="form-section-title">Janela da troca</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="sw-window">Janela institucional</label>
                <select id="sw-window" value={sf.swapWindow} onChange={(e) => changeWindow(e.target.value)}>
                  {WINDOWS.map((v) => <option key={v} value={v}>{v === "EXCECAO" ? "Exceção (fora do horário)" : label(v)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sw-resp">Autorizado por{sf.exceptionCase ? "" : " (exceção)"}</label>
                <select id="sw-resp" value={sf.authorizedBy} onChange={(e) => setSf({ ...sf, authorizedBy: e.target.value })} disabled={!sf.exceptionCase}>
                  {AUTHORIZERS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
              </div>
              {sf.exceptionCase && (
                <div className="field span-2">
                  <label htmlFor="sw-reason">Motivo da exceção</label>
                  <input id="sw-reason" value={sf.reason} onChange={(e) => setSf({ ...sf, reason: e.target.value })} placeholder="Avaliação do setor, motivo e base da autorização" />
                </div>
              )}
              <div className="field span-2">
                <label htmlFor="sw-notes">Observações</label>
                <textarea id="sw-notes" value={sf.notes} onChange={(e) => setSf({ ...sf, notes: e.target.value })} placeholder="Pendências, orientações repassadas, nome social..." />
              </div>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={savingSwap}>
                <Icon name="swap" size={16} />
                {savingSwap ? "Registrando..." : "Registrar troca"}
              </button>
              <button className="btn btn-light" type="button" onClick={clearSwapForm}>Limpar</button>
            </div>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <section className="card card-pad">
            <h2 className="section-title" style={{ marginTop: 0 }}>Horário institucional</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div className="hour-chip">
                <Icon name="clock" size={17} />
                <div>
                  <strong>Troca de acompanhantes</strong>
                  <span>07h às 09h e 18h às 20h</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">
          Trocas registradas{activePatient ? ` — ${sf.patientName || maskDocument(activePatient.cpf)}` : ""}
        </h2>
        <div className="actions">
          <label className="filter-label-inline">De <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="filter-label-inline">Até <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      </div>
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
            {swaps.map((s) => (
              <tr key={s.id}>
                <td>
                  <span className="cell-main">{s.patientName}</span>
                  {s.patientCpf && <div className="cell-sub">{docType(s.patientCpf)} {maskDocument(s.patientCpf)}</div>}
                </td>
                <td>{label(s.ward)}{s.bed ? <div className="cell-sub">Leito {s.bed}</div> : null}</td>
                <td>{s.outgoingCompanion || <span className="muted">—</span>}</td>
                <td>
                  <div className="cell-main" style={{ fontWeight: 500 }}>{s.incomingCompanion}</div>
                  {(s.incomingDocument || s.incomingContact) && (
                    <div className="cell-sub">
                      {[
                        s.incomingDocument ? `${s.incomingDocumentType || "CPF"} ${s.incomingDocument}` : null,
                        s.incomingContact,
                      ].filter(Boolean).join(" • ")}
                    </div>
                  )}
                </td>
                <td className="num">{s.swapNumber ?? "—"}</td>
                <td className="num">{fmtDateTime(s.swapTime)}</td>
                <td>
                  <span className={"badge " + (s.swapWindow === "EXCECAO" ? "red" : s.swapWindow === "NOITE_18_20" ? "navy" : "gold")}>
                    {label(s.swapWindow)}
                  </span>
                </td>
                <td>{s.exceptionCase ? <span className="badge red">{label(s.authorizedBy)}</span> : <span className="muted">Não</span>}</td>
              </tr>
            ))}
            {!swaps.length && (
              <tr>
                <td colSpan={8} className="empty">
                  {activePatient
                    ? "Nenhuma troca registrada para este paciente no período selecionado."
                    : "Informe acima o CPF ou CNS do paciente para ver as trocas registradas dele. Para consultar todas as trocas do período, use a página Todas as Trocas."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
