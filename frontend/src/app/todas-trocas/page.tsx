"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { api, docType, fmtDateTime, label, maskDocument, monthStartISO, todayISO } from "@/lib/api";

export default function TodasTrocasPage() {
  const [swaps, setSwaps] = useState<any[]>([]);
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setErr("");
    setLoading(true);
    api
      .get(`/swaps?from=${from}&to=${to}`)
      .then((s) => setSwaps(Array.isArray(s) ? s : []))
      .catch((e) => { setSwaps([]); setErr(e.message); })
      .finally(() => setLoading(false));
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div className="page-head no-print">
        <div>
          <div className="crumb">Operação • Trocas de acompanhantes</div>
          <h1 className="page-title">Todas as trocas de acompanhantes</h1>
        </div>
      </div>

      {err && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" size={17} /><span>{err}</span>
        </div>
      )}

      <div className="section-head">
        <h2 className="section-title">Trocas registradas no período</h2>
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
                  <span className="cell-main">{s.patientName || "—"}</span>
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
                  {loading ? "Carregando trocas..." : "Nenhuma troca registrada no período selecionado."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
