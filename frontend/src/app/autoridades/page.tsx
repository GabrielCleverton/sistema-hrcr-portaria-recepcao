"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { api, fmtDateTime, label, monthStartISO, todayISO } from "@/lib/api";

const blank = {
  personName: "", role: "", document: "", sector: "OUTRO", destination: "",
  registeredBy: "", notes: "",
};

const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];

export default function AutoridadesPage() {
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
      .get(`/access?from=${from}&to=${to}&type=AUTORIDADE`)
      .then((v) => setList(Array.isArray(v) ? v : []))
      .catch((e) => { setList([]); setErr(e.message); })
      .finally(() => setLoading(false));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  function set(k: string, v: any) {
    setForm((f: any) => ({ ...f, [k]: v }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    if (!form.personName.trim()) {
      setErr("Informe o nome da autoridade.");
      return;
    }
    if (!form.role.trim()) {
      setErr("Informe o cargo ou órgão da autoridade.");
      return;
    }
    setSaving(true);
    try {
      const saved: any = await api.post("/access", {
        ...form,
        personType: "AUTORIDADE",
        personName: form.personName.trim(),
        role: form.role.trim(),
        document: String(form.document || "").trim(),
      });
      setMsg(`Acesso de autoridade registrado com sucesso. Protocolo ${saved?.badgeNumber || "gerado pelo sistema"}.`);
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
      setMsg("Saída da autoridade registrada e credencial baixada.");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function removeAccess(a: any) {
    const ok = window.confirm(
      `Excluir o acesso de ${a.personName || "—"} (autoridade)? Esta ação não pode ser desfeita.`
    );
    if (!ok) return;
    setErr(""); setMsg("");
    try {
      await api.del(`/access/${a.id}`);
      setMsg("Acesso de autoridade excluído.");
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">Acesso e Portaria • Autoridades</div>
          <h1 className="page-title">Autoridades</h1>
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
          <h2 className="section-title" style={{ marginTop: 0 }}>Registrar acesso de autoridade</h2>
          <form onSubmit={save}>
            <h3 className="form-section-title">Autoridade</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="au-name">Nome completo *</label>
                <input
                  id="au-name"
                  value={form.personName}
                  onChange={(e) => set("personName", e.target.value)}
                  placeholder="Nome de quem está entrando"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="au-role">Cargo / órgão *</label>
                <input
                  id="au-role"
                  value={form.role}
                  onChange={(e) => set("role", e.target.value)}
                  placeholder="Ex.: Secretário de Saúde, Promotor, Deputado, Direção Geral"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="au-doc">Documento (RG / CPF)</label>
                <input
                  id="au-doc"
                  value={form.document}
                  onChange={(e) => set("document", e.target.value)}
                  placeholder="RG, CPF ou outro documento"
                />
              </div>
            </div>

            <h3 className="form-section-title">Destino e credencial</h3>
            <div className="grid-form">
              <div className="field">
                <label htmlFor="au-sector">Setor</label>
                <select id="au-sector" value={form.sector} onChange={(e) => set("sector", e.target.value)}>
                  {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="au-dest">Destino / motivo da visita</label>
                <input
                  id="au-dest"
                  value={form.destination}
                  onChange={(e) => set("destination", e.target.value)}
                  placeholder="Ex.: visita institucional, reunião com a direção"
                />
              </div>
              <div className="field">
                <label htmlFor="au-badge">Credencial / protocolo do sistema</label>
                <input id="au-badge" value="" readOnly placeholder="Gerado automaticamente ao registrar" />
                <div className="field-hint">O sistema gera o número de protocolo; não é necessário digitar.</div>
              </div>
              <div className="field">
                <label htmlFor="au-reg">Registrado por</label>
                <input
                  id="au-reg"
                  value={form.registeredBy}
                  onChange={(e) => set("registeredBy", e.target.value)}
                  placeholder="Profissional da portaria/recepção"
                />
              </div>
              <div className="field span-2">
                <label htmlFor="au-notes">Observações</label>
                <textarea
                  id="au-notes"
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Acompanhantes, agendas, orientações repassadas..."
                />
              </div>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                <Icon name="shield" size={16} />
                {saving ? "Registrando..." : "Registrar autoridade"}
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
                <div className="info-tile-title">Identificação</div>
                <div className="small muted">Registre nome completo, cargo/órgão e o documento apresentado na recepção.</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-title">Credencial / protocolo</div>
                <div className="small muted">O sistema gera o número de protocolo ao registrar. Registre a saída ao final do acesso.</div>
              </div>
              <div className="info-tile">
                <div className="info-tile-title">Relatórios</div>
                <div className="small muted">Os acessos de autoridades ficam disponíveis na aba Autoridades dos Relatórios.</div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">Autoridades registradas</h2>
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
              <th>Autoridade</th>
              <th>Documento</th>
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
                  {a.role && <div className="cell-sub">{a.role}</div>}
                </td>
                <td>{a.document || <span className="muted">—</span>}</td>
                <td>
                  <div>{label(a.sector)}</div>
                  {a.destination && <div className="cell-sub">{a.destination}</div>}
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
                <td colSpan={7} className="empty">
                  {loading ? "Carregando autoridades..." : "Nenhuma autoridade registrada no período selecionado."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
