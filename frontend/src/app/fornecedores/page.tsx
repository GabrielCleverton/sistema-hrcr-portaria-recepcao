"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { api, cnpjComplete, fmtDateTime, label, maskCnpj, monthStartISO, onlyDigits, todayISO } from "@/lib/api";

const blank = {
  company: true, personName: "", document: "", sector: "OUTRO", destination: "",
  registeredBy: "", notes: "",
};

const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];

export default function FornecedoresPage() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...blank });
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/access?from=${from}&to=${to}&type=FORNECEDOR`)
      .then((v) => setList(Array.isArray(v) ? v : []))
      .catch((e) => { setList([]); setErr(e.message); })
      .finally(() => setLoading(false));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  function set(k: string, v: any) {
    setForm((f: any) => ({ ...f, [k]: v }));
  }

  function setCompany(company: boolean) {
    setForm((f: any) => ({ ...f, company, document: "" }));
  }

  const docDigits = onlyDigits(form.document);
  const cnpjMissing = form.company && docDigits.length > 0 && docDigits.length < 14 ? 14 - docDigits.length : 0;
  const cnpjIncomplete = form.company && docDigits.length > 0 && docDigits.length !== 14;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    if (form.company && !cnpjComplete(form.document)) {
      const missing = 14 - docDigits.length;
      setErr(missing > 0
        ? `CNPJ incompleto: informe os 14 números do CNPJ da empresa (faltam ${missing}).`
        : "CNPJ inválido: o CNPJ deve ter exatamente 14 números.");
      return;
    }
    if (!form.personName.trim()) {
      setErr("Informe o nome do fornecedor ou a razão social da empresa.");
      return;
    }
    setSaving(true);
    try {
      const saved: any = await api.post("/access", {
        ...form,
        personType: "FORNECEDOR",
        personName: form.personName.trim(),
        document: form.company ? onlyDigits(form.document) : String(form.document || "").trim(),
      });
      setMsg(`${form.company ? "Acesso de fornecedor (empresa)" : "Acesso de fornecedor (pessoa física)"} registrado com sucesso. Protocolo ${saved?.badgeNumber || "gerado pelo sistema"}.`);
      setForm({ ...blank, sector: form.sector, registeredBy: form.registeredBy });
      load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function checkout(id: number) {
    setErr("");
    try {
      await api.put(`/access/${id}/exit`);
      setMsg("Saída do fornecedor registrada e credencial baixada.");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function removeAccess(a: any) {
    const ok = window.confirm(
      `Excluir o acesso de ${a.personName || "—"}${a.company && a.document ? ` (CNPJ ${maskCnpj(a.document)})` : ""}? Esta ação não pode ser desfeita.`
    );
    if (!ok) return;
    setErr(""); setMsg("");
    try {
      await api.del(`/access/${a.id}`);
      setMsg("Acesso de fornecedor excluído.");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">Acesso e Portaria • Fornecedores</div>
          <h1 className="page-title">Fornecedores</h1>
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
          <h2 className="section-title" style={{ marginTop: 0 }}>Registrar acesso de fornecedor</h2>
          <form onSubmit={save}>
            <h3 className="form-section-title">Fornecedor</h3>
            <div className="grid-form">
              <div className="field span-2">
                <label>Tipo de fornecedor</label>
                <div style={{ display: "flex", gap: 8, maxWidth: 420 }}>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={form.company}
                      onChange={() => setCompany(true)}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>Empresa (CNPJ)</span>
                  </label>
                  <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
                    <input
                      type="checkbox"
                      checked={!form.company}
                      onChange={() => setCompany(false)}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>Pessoa física (RG/CPF)</span>
                  </label>
                </div>
              </div>

              <div className="field">
                <label htmlFor="fn-name">{form.company ? "Razão social / nome fantasia" : "Nome completo do fornecedor"}</label>
                <input
                  id="fn-name"
                  value={form.personName}
                  onChange={(e) => set("personName", e.target.value)}
                  placeholder={form.company ? "Nome da empresa fornecedora" : "Nome de quem está entregando/prestando serviço"}
                  required
                />
              </div>

              {form.company ? (
                <div className="field">
                  <label htmlFor="fn-cnpj">CNPJ da empresa *</label>
                  <input
                    id="fn-cnpj"
                    value={form.document}
                    onChange={(e) => set("document", maskCnpj(e.target.value))}
                    placeholder="00.000.000/0000-00"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    pattern="[0-9]{2}\.[0-9]{3}\.[0-9]{3}\/[0-9]{4}-[0-9]{2}"
                    title="Informe os 14 números do CNPJ (00.000.000/0000-00)"
                    aria-invalid={cnpjIncomplete}
                  />
                  {cnpjIncomplete && (
                    <div className="field-hint" style={{ color: "var(--red)", display: "flex", alignItems: "center", gap: 5 }}>
                      <Icon name="alert" size={12} />
                      CNPJ incompleto: informe os 14 números do CNPJ (faltam {cnpjMissing}).
                    </div>
                  )}
                  <div className="field-hint">O CNPJ deve ter exatamente os 14 números exigidos, no formato 00.000.000/0000-00.</div>
                </div>
              ) : (
                <div className="field">
                  <label htmlFor="fn-doc">Documento (RG / CPF)</label>
                  <input
                    id="fn-doc"
                    value={form.document}
                    onChange={(e) => set("document", e.target.value)}
                    placeholder="RG, CPF ou outro documento"
                  />
                </div>
              )}
            </div>

            <h3 className="form-section-title">Destino e credencial</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="fn-sector">Setor</label>
                <select id="fn-sector" value={form.sector} onChange={(e) => set("sector", e.target.value)}>
                  {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="fn-dest">Destino / finalidade</label>
                <input
                  id="fn-dest"
                  value={form.destination}
                  onChange={(e) => set("destination", e.target.value)}
                  placeholder="Ex.: entrega de materiais, manutenção de equipamento"
                />
              </div>
              <div className="field">
                <label htmlFor="fn-badge">Credencial / protocolo do sistema</label>
                <input id="fn-badge" value="" readOnly placeholder="Gerado automaticamente ao registrar" />
                <div className="field-hint">O sistema gera o número de protocolo; não é necessário digitar.</div>
              </div>
              <div className="field">
                <label htmlFor="fn-reg">Registrado por</label>
                <input
                  id="fn-reg"
                  value={form.registeredBy}
                  onChange={(e) => set("registeredBy", e.target.value)}
                  placeholder="Profissional da portaria/recepção"
                />
              </div>
              <div className="field span-2">
                <label htmlFor="fn-notes">Observações</label>
                <textarea
                  id="fn-notes"
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Nota fiscal, responsável pelo setor, autorização de entrada..."
                />
              </div>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                <Icon name="building" size={16} />
                {saving ? "Registrando..." : "Registrar fornecedor"}
              </button>
              <button className="btn btn-light" type="button" onClick={() => setForm({ ...blank })}>
                Limpar
              </button>
            </div>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <section className="card card-pad">
            <h2 className="section-title" style={{ marginTop: 0 }}>Orientações</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div className="info-tile">
                <div className="info-tile-title">Empresa</div>
                <div className="small muted">Marque “Empresa (CNPJ)”. O CNPJ é obrigatório e precisa ter exatamente os 14 números (00.000.000/0000-00).</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-title">Pessoa física</div>
                <div className="small muted">Marque “Pessoa física (RG/CPF)” para prestadores e entregadores autônomos.</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-title">Credencial / protocolo</div>
                <div className="small muted">O sistema gera o número de protocolo ao registrar. Registre a saída ao final do acesso.</div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">Fornecedores registrados</h2>
        <div className="actions">
          <label className="filter-label-inline">De <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="filter-label-inline">Até <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <button className="btn btn-primary btn-sm" type="button" onClick={load} disabled={loading}>
            <Icon name="refresh" size={14} />
            {loading ? "Carregando..." : "Atualizar"}
          </button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fornecedor</th>
              <th>Setor / destino</th>
              <th>Entrada</th>
              <th>Credencial / protocolo</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id}>
                <td>
                  <span className="cell-main">{a.personName}</span>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 3 }}>
                    <span className={"badge " + (a.company ? "navy" : "gray")}>{a.company ? "Empresa" : "Pessoa física"}</span>
                    {a.document && (
                      <span className="cell-sub" style={{ marginTop: 0 }}>
                        {a.company ? `CNPJ ${maskCnpj(a.document)}` : `Doc. ${a.document}`}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <div>{label(a.sector)}</div>
                  {(a.destination || a.bed) && (
                    <div className="cell-sub">{[a.destination, a.bed ? `Leito ${a.bed}` : null].filter(Boolean).join(" • ")}</div>
                  )}
                </td>
                <td className="num">{fmtDateTime(a.entryTime)}</td>
                <td>{a.badgeNumber || <span className="muted">—</span>}</td>
                <td><span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span></td>
                <td style={{ textAlign: "right" }}>
                  <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {a.status === "DENTRO" && (
                      <button className="btn btn-light btn-sm" type="button" onClick={() => checkout(a.id)}>
                        <Icon name="check" size={14} />
                        Registrar saída
                      </button>
                    )}
                    <button
                      className="btn btn-danger-outline btn-sm"
                      type="button"
                      onClick={() => removeAccess(a)}
                      title="Excluir acesso"
                      aria-label={`Excluir acesso de ${a.personName || ""}`}
                    >
                      <Icon name="trash" size={14} />
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={6} className="empty">
                  {loading ? "Carregando fornecedores..." : "Nenhum fornecedor registrado no período selecionado."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
