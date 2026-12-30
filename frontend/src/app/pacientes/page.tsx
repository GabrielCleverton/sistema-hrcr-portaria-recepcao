"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import BrandMark from "@/components/BrandMark";
import PatientReportParts from "@/components/PatientReportParts";
import { api, docType, fmtAge, fmtDate, fmtDateTime, label, maskCns, maskCpf, maskDocument, monthStartISO, onlyDigits, todayISO } from "@/lib/api";

const patientBlank = { cpf: "", name: "", birthDate: "", city: "", ward: "CLINICA_MEDICA", bed: "", notes: "" };
const companionBlank = {
  companionName: "", companionDocument: "", companionDocumentType: "CPF", companionAge: "", companionContact: "",
  companionRelationship: "", companionNotes: "",
};
const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];

export default function PacientesPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<any>({ ...patientBlank });
  const [patientDocType, setPatientDocType] = useState<"CPF" | "CNS">("CPF");
  const [compForm, setCompForm] = useState<any>({ ...companionBlank });
  const [withCompanion, setWithCompanion] = useState(true);
  const [saving, setSaving] = useState(false);

  const patientDigits = onlyDigits(form.cpf);
  const patientExpected = patientDocType === "CPF" ? 11 : 15;
  const patientMissing = patientDigits.length > 0 && patientDigits.length < patientExpected ? patientExpected - patientDigits.length : 0;
  const patientIncomplete = patientDigits.length > 0 && patientDigits.length !== patientExpected;

  const search = useCallback(() => {
    api.get(`/patients?q=${encodeURIComponent(q)}`).then(setResults).catch((e) => setErr(e.message));
  }, [q]);

  useEffect(() => {
    const t = setTimeout(search, 250);
    return () => clearTimeout(t);
  }, [search]);

  const loadReport = useCallback(
    (cpf: string, f = from, t = to) => {
      setErr("");
      setMsg("");
      setLoading(true);
      api
        .get(`/patients/${cpf}/report?from=${f}&to=${t}`)
        .then((r: any) => setReport(r))
        .catch((e) => { setReport(null); setErr(e.message); })
        .finally(() => setLoading(false));
    },
    [from, to]
  );

  function goToTrocas(p: any) {
    const params = new URLSearchParams();
    params.set("patientCpf", onlyDigits(p.cpf));
    if (p.name) params.set("patientName", p.name);
    router.push(`/trocas?${params.toString()}`);
  }

  function selectPatient(p: any) {
    setSelected(p);
    setPatientDocType(docType(p.cpf) === "CNS" ? "CNS" : "CPF");
    setForm({
      cpf: maskDocument(p.cpf),
      name: p.name || "",
      birthDate: p.birthDate || "",
      city: p.city || "",
      ward: p.ward || "CLINICA_MEDICA",
      bed: p.bed || "",
      notes: p.notes || "",
    });
    setCompForm({ ...companionBlank });
    setWithCompanion(false);
    loadReport(p.cpf);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Abre o paciente no formulário de edição e posiciona o cursor no nome. */
  function editPatient(p: any) {
    selectPatient(p);
    setTimeout(() => {
      const el = document.getElementById("pt-name") as HTMLInputElement | null;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
      el?.select();
    }, 80);
  }

  function newPatient() {
    setForm({ ...patientBlank });
    setPatientDocType("CPF");
    setCompForm({ ...companionBlank });
    setWithCompanion(true);
    setSelected(null);
    setReport(null);
    setErr(""); setMsg("");
  }

  function changePatientDocType(type: "CPF" | "CNS") {
    if (type === patientDocType) return;
    setPatientDocType(type);
    setForm((f: any) => ({ ...f, cpf: "" }));
  }

  function setComp(k: string, v: any) {
    setCompForm((f: any) => ({ ...f, [k]: v }));
  }

  function changeCompanionDocType(type: string) {
    setCompForm((f: any) => ({
      ...f,
      companionDocumentType: type,
      companionDocument: type === "CPF" ? maskCpf(f.companionDocument) : f.companionDocument,
    }));
  }

  async function removePatient(p: any) {
    const labelName = `${p.name || "Sem nome"} — ${docType(p.cpf)} ${maskDocument(p.cpf)}`;
    const ok = window.confirm(
      `Excluir o paciente ${labelName}?\n\nTodos os registros vinculados (acessos, acompanhantes, trocas e ocorrências) também serão excluídos. Esta ação não pode ser desfeita.`
    );
    if (!ok) return;
    setErr(""); setMsg("");
    try {
      await api.del(`/patients/${onlyDigits(p.cpf)}`);
      setMsg(`Paciente ${p.name || ""} excluído com os registros vinculados.`);
      if (selected?.cpf === p.cpf) {
        setSelected(null);
        setReport(null);
        setForm({ ...patientBlank });
        setPatientDocType("CPF");
        setCompForm({ ...companionBlank });
        setWithCompanion(true);
      }
      search();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function savePatient(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    const docDigits = onlyDigits(form.cpf);
    if (patientDocType === "CPF" && docDigits.length !== 11) {
      setErr("Informe os 11 números do CPF do paciente.");
      return;
    }
    if (patientDocType === "CNS" && docDigits.length !== 15) {
      setErr("Informe os 15 números do CNS do paciente.");
      return;
    }
    if (withCompanion && !compForm.companionName.trim()) {
      setErr("Informe o nome do 1º acompanhante ou desmarque a opção de cadastrá-lo junto com o paciente.");
      return;
    }
    setSaving(true);
    try {
      const saved: any = await api.post("/patients", { ...form, cpf: onlyDigits(form.cpf) });
      let savedCompanion = false;
      if (withCompanion) {
        const compDoc = compForm.companionDocumentType === "CPF"
          ? onlyDigits(compForm.companionDocument)
          : String(compForm.companionDocument || "").trim();
        await api.post("/companions", {
          patientCpf: saved.cpf,
          patientName: saved.name,
          patientDocument: saved.cpf,
          city: saved.city || "",
          ward: saved.ward || "CLINICA_MEDICA",
          bed: saved.bed || "",
          companionName: compForm.companionName.trim(),
          companionDocument: compDoc,
          companionDocumentType: compForm.companionDocumentType,
          contact: compForm.companionContact,
          relationship: compForm.companionRelationship,
          age: compForm.companionAge ? Number(compForm.companionAge) : null,
          entryDate: todayISO(),
          notes: compForm.companionNotes,
        });
        savedCompanion = true;
      }
      setMsg(savedCompanion
        ? "Paciente e 1º acompanhante cadastrados com sucesso."
        : "Cadastro do paciente salvo.");
      setCompForm({ ...companionBlank });
      setWithCompanion(false);
      setSelected(saved);
      search();
      loadReport(saved.cpf);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head no-print">
        <div>
          <div className="crumb">Gestão • Pacientes e prontuário de portaria</div>
          <h1 className="page-title">Relatório por paciente (CPF ou CNS)</h1>
        </div>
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

      <div className="split no-print">
        <section className="card card-pad">
          <h2 className="section-title" style={{ marginTop: 0 }}>Buscar paciente no banco</h2>
          <div className="field">
            <label htmlFor="pt-q">CPF, CNS ou nome do paciente</label>
            <input
              id="pt-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Digite o CPF, o CNS ou parte do nome"
              autoComplete="off"
            />
          </div>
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
                {results.map((p) => (
                  <tr key={p.cpf} style={selected?.cpf === p.cpf ? { background: "var(--teal-50, #eefaf8)" } : undefined}>
                    <td className="num">
                      {maskDocument(p.cpf)}
                      <div className="cell-sub">{docType(p.cpf)}</div>
                    </td>
                    <td>
                      <button type="button" className="patient-pick" onClick={() => goToTrocas(p)} title="Ir para Trocas com este paciente">
                        <span className="cell-main">{p.name || "Sem nome cadastrado"}</span>
                        {(p.city || p.birthDate) && (
                          <span className="cell-sub">{[p.city, p.birthDate ? fmtDate(p.birthDate) : null].filter(Boolean).join(" • ")}</span>
                        )}
                      </button>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button className="btn btn-primary btn-sm" onClick={() => goToTrocas(p)} type="button" title="Ir para Trocas com este paciente">
                        <Icon name="swap" size={14} />
                        Selecionar
                      </button>{" "}
                      <button className="btn btn-light btn-sm" onClick={() => selectPatient(p)} type="button" title="Abrir relatório deste paciente">
                        <Icon name="report" size={14} />
                        Relatório
                      </button>{" "}
                      <button
                        className="btn btn-light btn-sm"
                        onClick={() => editPatient(p)}
                        type="button"
                        title="Editar as informações deste paciente"
                        aria-label={`Editar paciente ${p.name || ""}`}
                      >
                        <Icon name="edit" size={14} />
                        Editar
                      </button>{" "}
                      <button
                        className="btn btn-sm btn-danger-outline"
                        onClick={() => removePatient(p)}
                        type="button"
                        title="Excluir paciente e registros vinculados"
                        aria-label={`Excluir paciente ${p.name || ""}`}
                      >
                        <Icon name="trash" size={14} />
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
                {!results.length && (
                  <tr>
                    <td colSpan={3} className="empty">
                      Nenhum paciente encontrado. Cadastre-o ao lado usando o CPF ou o CNS como chave.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="section-title" style={{ marginTop: 0 }}>
            {selected ? "Editar dados do paciente" : "Cadastrar / atualizar paciente"}
          </h2>
          <form onSubmit={savePatient}>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="pt-cpf">CPF ou CNS (chave primária)</label>
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={patientDocType === "CPF"}
                      onChange={() => changePatientDocType("CPF")}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>CPF (11 números)</span>
                  </label>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={patientDocType === "CNS"}
                      onChange={() => changePatientDocType("CNS")}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>CNS (15 números)</span>
                  </label>
                </div>
                <input
                  id="pt-cpf"
                  value={form.cpf}
                  onChange={(e) => setForm({
                    ...form,
                    cpf: patientDocType === "CPF" ? maskCpf(e.target.value) : maskCns(e.target.value),
                  })}
                  placeholder={patientDocType === "CPF" ? "000.000.000-00" : "000 0000 0000 0000"}
                  inputMode="numeric"
                  required
                  pattern={patientDocType === "CPF"
                    ? "[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}"
                    : "[0-9]{3} [0-9]{4} [0-9]{4} [0-9]{4}"}
                  title={patientDocType === "CPF"
                    ? "Informe os 11 números do CPF (000.000.000-00)"
                    : "Informe os 15 números do CNS (000 0000 0000 0000)"}
                  aria-invalid={patientIncomplete}
                />
                {patientIncomplete && (
                  <div className="field-hint" style={{ color: "var(--red)", display: "flex", alignItems: "center", gap: 5 }}>
                    <Icon name="alert" size={12} />
                    {patientDocType === "CPF"
                      ? `CPF incompleto: informe os 11 números (faltam ${patientMissing}).`
                      : `CNS incompleto: informe os 15 números (faltam ${patientMissing}).`}
                  </div>
                )}
              </div>
              <div className="field">
                <label htmlFor="pt-name">Nome completo</label>
                <input id="pt-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="pt-birth">Data de nascimento</label>
                <input id="pt-birth" type="date" value={form.birthDate || ""} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
                {form.birthDate && (
                  <div className="field-hint">Idade calculada: {fmtAge(form.birthDate) || "—"}</div>
                )}
              </div>
              <div className="field">
                <label htmlFor="pt-city">Cidade</label>
                <input id="pt-city" value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="pt-ward">Enfermaria / setor</label>
                <select id="pt-ward" value={form.ward || "CLINICA_MEDICA"} onChange={(e) => setForm({ ...form, ward: e.target.value })}>
                  {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pt-bed">Leito nº</label>
                <input id="pt-bed" value={form.bed || ""} onChange={(e) => setForm({ ...form, bed: e.target.value })} placeholder="Ex.: 12" />
              </div>
              <div className="field span-2">
                <label htmlFor="pt-notes">Observações</label>
                <textarea id="pt-notes" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>

            <label className="checkbox" style={{ marginTop: 14 }}>
              <input
                type="checkbox"
                checked={withCompanion}
                onChange={(e) => setWithCompanion(e.target.checked)}
              />
              <span style={{ fontWeight: 600, fontSize: 13 }}>Cadastrar o 1º acompanhante junto com o paciente</span>
            </label>

            {withCompanion && (
              <>
                <h3 className="form-section-title">1º acompanhante</h3>
                <div className="grid-form">
                  <div className="field">
                    <label htmlFor="cp-name">Nome do acompanhante</label>
                    <input id="cp-name" value={compForm.companionName} onChange={(e) => setComp("companionName", e.target.value)} required />
                  </div>
                  <div className="field">
                    <label htmlFor="cp-doc">Documento do acompanhante (CPF ou RG)</label>
                    <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                      <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                        <input
                          type="checkbox"
                          checked={compForm.companionDocumentType === "CPF"}
                          onChange={() => changeCompanionDocType("CPF")}
                        />
                        <span style={{ fontWeight: 600, fontSize: 13 }}>CPF</span>
                      </label>
                      <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                        <input
                          type="checkbox"
                          checked={compForm.companionDocumentType === "RG"}
                          onChange={() => changeCompanionDocType("RG")}
                        />
                        <span style={{ fontWeight: 600, fontSize: 13 }}>RG</span>
                      </label>
                    </div>
                    <input
                      id="cp-doc"
                      value={compForm.companionDocument}
                      onChange={(e) => setComp(
                        "companionDocument",
                        compForm.companionDocumentType === "CPF" ? maskCpf(e.target.value) : e.target.value
                      )}
                      placeholder={compForm.companionDocumentType === "CPF" ? "000.000.000-00" : "Número do RG"}
                      inputMode={compForm.companionDocumentType === "CPF" ? "numeric" : undefined}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="cp-age">Idade</label>
                    <input id="cp-age" type="number" min={0} value={compForm.companionAge} onChange={(e) => setComp("companionAge", e.target.value)} placeholder="Ex.: 34" />
                  </div>
                  <div className="field">
                    <label htmlFor="cp-contact">Contato</label>
                    <input id="cp-contact" value={compForm.companionContact} onChange={(e) => setComp("companionContact", e.target.value)} placeholder="Telefone com DDD" />
                  </div>
                  <div className="field">
                    <label htmlFor="cp-rel">Vínculo</label>
                    <input id="cp-rel" value={compForm.companionRelationship} onChange={(e) => setComp("companionRelationship", e.target.value)} placeholder="Ex.: cônjuge, filho(a), responsável" />
                  </div>
                  <div className="field span-2">
                    <label htmlFor="cp-notes">Observações do acompanhante</label>
                    <input id="cp-notes" value={compForm.companionNotes} onChange={(e) => setComp("companionNotes", e.target.value)} placeholder="Direitos legais, necessidades específicas, nome social..." />
                    <div className="field-hint">A enfermaria e o leito informados no cadastro do paciente são usados também para o acompanhante.</div>
                  </div>
                </div>
              </>
            )}

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                <Icon name="save" size={16} />
                {saving ? "Salvando..." : withCompanion ? "Salvar paciente e acompanhante" : "Salvar cadastro"}
              </button>
              <button className="btn btn-light" type="button" onClick={newPatient}>
                Novo paciente
              </button>
            </div>
          </form>
        </section>
      </div>

      <div className="card filter-bar no-print" style={{ marginTop: 18 }}>
        <div className="field">
          <label htmlFor="pt-from">Período — de</label>
          <input id="pt-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pt-to">Até</label>
          <input id="pt-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button
          className="btn btn-primary"
          onClick={() => selected && loadReport(selected.cpf)}
          disabled={!selected || loading}
        >
          <Icon name="refresh" size={16} />
          {loading ? "Gerando..." : "Gerar relatório do paciente"}
        </button>
        <span className="spacer" />
        <button className="btn btn-dark" onClick={() => window.print()} disabled={!report}>
          <Icon name="printer" size={16} />
          Imprimir / Salvar PDF
        </button>
      </div>

      {report && (
        <>
          <div className="print-header">
            <div className="print-header-brand">
              <BrandMark size={38} />
              <div style={{ textAlign: "left" }}>
                <h1>Hospital Regional de Catolé do Rocha</h1>
                <p>Dr. Américo Maia de Vasconcelos • Secretaria de Estado da Saúde • Governo da Paraíba</p>
              </div>
            </div>
            <p className="print-title">
              Relatório de Portaria por Paciente — Acessos, Acompanhantes, Trocas e Ocorrências
            </p>
            <div className="print-meta">
              <span><strong>Paciente:</strong> {report.patient?.name}</span>
              <span><strong>{docType(report.patient?.cpf)}:</strong> {maskDocument(report.patient?.cpf)}</span>
              <span><strong>Nascimento:</strong> {report.patient?.birthDate ? fmtDate(report.patient.birthDate) : "—"}{report.patient?.birthDate && fmtAge(report.patient.birthDate) ? ` (${fmtAge(report.patient.birthDate)})` : ""}</span>
              <span><strong>Enfermaria / leito:</strong> {report.patient?.ward ? label(report.patient.ward) : "—"}{report.patient?.bed ? ` • Leito ${report.patient.bed}` : ""}</span>
              <span><strong>Período:</strong> {fmtDate(report.from)} a {fmtDate(report.to)}</span>
              <span><strong>Emitido em:</strong> {fmtDateTime(new Date().toISOString())}</span>
              <span><strong>Documento:</strong> uso interno • LGPD</span>
            </div>
          </div>

          <div className="card card-pad no-print" style={{ marginBottom: 18 }}>
            <div className="report-meta">
              <span><strong>Paciente:</strong> {report.patient?.name}</span>
              <span><strong>{docType(report.patient?.cpf)}:</strong> {maskDocument(report.patient?.cpf)}</span>
              <span><strong>Idade:</strong> {fmtAge(report.patient?.birthDate) || "—"}</span>
              <span><strong>Enfermaria / leito:</strong> {report.patient?.ward ? label(report.patient.ward) : "—"}{report.patient?.bed ? ` • Leito ${report.patient.bed}` : ""}</span>
              <span><strong>Período:</strong> {fmtDate(report.from)} a {fmtDate(report.to)}</span>
              <span><strong>Acessos:</strong> {report.totalAccesses}</span>
              <span><strong>Acompanhantes:</strong> {report.totalCompanions} ({report.activeCompanions} ativos)</span>
              <span><strong>Trocas:</strong> {report.totalSwaps}</span>
              <span><strong>Ocorrências:</strong> {report.totalOccurrences}</span>
              <span><strong>Último movimento:</strong> {report.lastMovement ? fmtDateTime(report.lastMovement) : "—"}</span>
            </div>
          </div>

          <PatientReportParts key={report.patient?.cpf} report={report} />
        </>
      )}

      {!report && !selected && (
        <div className="card card-pad" style={{ marginTop: 18 }}>
          <div className="alert alert-info" style={{ margin: 0 }}>
            <Icon name="search" size={17} />
            <span>Pesquise e selecione um paciente acima para visualizar e imprimir o relatório completo dele.</span>
          </div>
        </div>
      )}
    </div>
  );
}
