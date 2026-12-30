"use client";
import { useState } from "react";
import { docType, fmtAge, fmtDate, fmtDateTime, label, maskDocument } from "@/lib/api";

export type PatientPart = "RESUMO" | "DADOS" | "ACESSOS" | "ACOMPANHANTES" | "TROCAS" | "OCORRENCIAS";

const PART_LABELS: Record<PatientPart, string> = {
  RESUMO: "Resumo",
  DADOS: "Dados cadastrais",
  ACESSOS: "Acessos e visitas",
  ACOMPANHANTES: "Acompanhantes",
  TROCAS: "Trocas",
  OCORRENCIAS: "Ocorrências",
};

/**
 * Relatório geral do paciente separado por partes (uma parte visível por vez),
 * com dados cadastrais, acessos/visitas, acompanhantes, trocas e ocorrências.
 * Fornecedores e autoridades não entram no relatório do paciente.
 */
export default function PatientReportParts({ report }: { report: any }) {
  const [part, setPart] = useState<PatientPart>("RESUMO");

  const patient = report?.patient || {};
  const accesses = (report?.accesses || []).filter(
    (a: any) => a.personType !== "FORNECEDOR" && a.personType !== "AUTORIDADE"
  );
  const companions: any[] = report?.companions || [];
  const swaps: any[] = report?.swaps || [];
  const occurrences: any[] = report?.occurrences || [];
  const activeCompanions = companions.filter((c) => c.active).length;

  const tabs: { id: PatientPart; label: string; count?: number }[] = [
    { id: "RESUMO", label: PART_LABELS.RESUMO },
    { id: "DADOS", label: PART_LABELS.DADOS },
    { id: "ACESSOS", label: PART_LABELS.ACESSOS, count: accesses.length },
    { id: "ACOMPANHANTES", label: PART_LABELS.ACOMPANHANTES, count: companions.length },
    { id: "TROCAS", label: PART_LABELS.TROCAS, count: swaps.length },
    { id: "OCORRENCIAS", label: PART_LABELS.OCORRENCIAS, count: occurrences.length },
  ];

  return (
    <div>
      <div className="report-tabs no-print" role="tablist" aria-label="Partes do relatório do paciente" style={{ marginTop: 6 }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={part === t.id}
            className={"report-tab" + (part === t.id ? " active" : "")}
            onClick={() => setPart(t.id)}
          >
            {t.label}{typeof t.count === "number" ? ` (${t.count})` : ""}
          </button>
        ))}
      </div>

      {part === "RESUMO" && (
        <>
          <h2 className="section-title">Resumo geral do paciente</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "40%" }}>Item</th>
                  <th>Informação</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Paciente</td><td><strong>{patient.name || "—"}</strong></td></tr>
                <tr><td>{docType(patient.cpf)}</td><td>{maskDocument(patient.cpf) || "—"}</td></tr>
                <tr><td>Nascimento / idade</td><td>{patient.birthDate ? fmtDate(patient.birthDate) : "—"}{fmtAge(patient.birthDate) ? ` (${fmtAge(patient.birthDate)})` : ""}</td></tr>
                <tr><td>Enfermaria / leito</td><td>{patient.ward ? label(patient.ward) : "—"}{patient.bed ? ` • Leito ${patient.bed}` : ""}</td></tr>
                <tr><td>Acessos e visitas</td><td><strong>{accesses.length}</strong></td></tr>
                <tr><td>Acompanhantes</td><td><strong>{companions.length}</strong> ({activeCompanions} ativo{activeCompanions === 1 ? "" : "s"})</td></tr>
                <tr><td>Trocas de acompanhantes</td><td><strong>{swaps.length}</strong></td></tr>
                <tr><td>Ocorrências</td><td><strong>{occurrences.length}</strong></td></tr>
                <tr><td>Último movimento</td><td>{report?.lastMovement ? fmtDateTime(report.lastMovement) : "—"}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {part === "DADOS" && (
        <>
          <h2 className="section-title">Dados cadastrais do paciente</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "32%" }}>Campo</th>
                  <th>Informação</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Nome completo</td><td><strong>{patient.name || "—"}</strong></td></tr>
                <tr><td>{docType(patient.cpf)}</td><td>{maskDocument(patient.cpf) || "—"}</td></tr>
                <tr><td>Data de nascimento</td><td>{patient.birthDate ? fmtDate(patient.birthDate) : "—"}</td></tr>
                <tr><td>Idade</td><td>{fmtAge(patient.birthDate) || "—"}</td></tr>
                <tr><td>Cidade</td><td>{patient.city || "—"}</td></tr>
                <tr><td>Enfermaria / setor</td><td>{patient.ward ? label(patient.ward) : "—"}</td></tr>
                <tr><td>Leito</td><td>{patient.bed || "—"}</td></tr>
                <tr><td>Observações</td><td>{patient.notes || "—"}</td></tr>
                <tr><td>Cadastrado em</td><td>{patient.createdAt ? fmtDateTime(patient.createdAt) : "—"}</td></tr>
                <tr><td>Atualizado em</td><td>{patient.updatedAt ? fmtDateTime(patient.updatedAt) : "—"}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {part === "ACESSOS" && (
        <>
          <h2 className="section-title">Acessos e visitas do paciente</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pessoa</th>
                  <th>Tipo</th>
                  <th>Documento</th>
                  <th>Setor / leito</th>
                  <th>Entrada</th>
                  <th>Saída</th>
                  <th>Credencial / protocolo</th>
                  <th>Exceção</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {accesses.map((a: any) => (
                  <tr key={a.id}>
                    <td><span className="cell-main">{a.personName || "—"}</span></td>
                    <td>{label(a.personType)}</td>
                    <td>{a.document || "—"}</td>
                    <td>{label(a.sector)}{a.bed ? ` • ${a.bed}` : ""}</td>
                    <td className="num">{fmtDateTime(a.entryTime)}</td>
                    <td className="num">{fmtDateTime(a.exitTime)}</td>
                    <td>{a.badgeNumber || "—"}</td>
                    <td>{a.exceptionCase ? label(a.authorizedBy) : "—"}</td>
                    <td><span className={"badge " + (a.status === "SAIU" ? "gray" : "green")}>{label(a.status)}</span></td>
                  </tr>
                ))}
                {!accesses.length && <tr><td colSpan={9} className="empty">Nenhum acesso ou visita vinculado ao paciente no período.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {part === "ACOMPANHANTES" && (
        <>
          <h2 className="section-title">Acompanhantes do paciente</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Acompanhante</th>
                  <th>Enfermaria / leito</th>
                  <th>Entrada</th>
                  <th>Saída</th>
                  <th>Vínculo</th>
                  <th>Contato</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {companions.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <span className="cell-main">{c.companionName || "—"}</span>
                      {c.companionDocument ? <div className="cell-sub">{c.companionDocumentType || "CPF"} {c.companionDocument}</div> : null}
                    </td>
                    <td>{label(c.ward)}{c.bed ? ` • ${c.bed}` : ""}</td>
                    <td className="num">{fmtDateTime(c.entryTime)}</td>
                    <td className="num">{fmtDateTime(c.exitTime)}</td>
                    <td>{c.relationship || "—"}</td>
                    <td>{c.contact || "—"}</td>
                    <td><span className={"badge " + (c.active ? "green" : "gray")}>{c.active ? "Ativo" : "Saída registrada"}</span></td>
                  </tr>
                ))}
                {!companions.length && <tr><td colSpan={7} className="empty">Nenhum acompanhante vinculado ao paciente no período.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {part === "TROCAS" && (
        <>
          <h2 className="section-title">Trocas de acompanhantes do paciente</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Setor / leito</th>
                  <th>Quem sai</th>
                  <th>Quem entra</th>
                  <th>Horário do registro</th>
                  <th>Janela</th>
                  <th>Exceção</th>
                </tr>
              </thead>
              <tbody>
                {swaps.map((s: any) => (
                  <tr key={s.id}>
                    <td className="num">{s.swapNumber ?? "—"}</td>
                    <td>{label(s.ward)}{s.bed ? ` • ${s.bed}` : ""}</td>
                    <td>{s.outgoingCompanion || "—"}</td>
                    <td>
                      {s.incomingCompanion || "—"}
                      {s.incomingDocument && (
                        <div className="cell-sub">{s.incomingDocumentType || "CPF"} {s.incomingDocument}</div>
                      )}
                    </td>
                    <td className="num">{fmtDateTime(s.swapTime)}</td>
                    <td><span className={"badge " + (s.swapWindow === "EXCECAO" ? "red" : s.swapWindow === "NOITE_18_20" ? "navy" : "gold")}>{label(s.swapWindow)}</span></td>
                    <td>{s.exceptionCase ? label(s.authorizedBy) : "—"}</td>
                  </tr>
                ))}
                {!swaps.length && <tr><td colSpan={7} className="empty">Nenhuma troca vinculada ao paciente no período.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {part === "OCORRENCIAS" && (
        <>
          <h2 className="section-title">Ocorrências do paciente</h2>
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
                {occurrences.map((o: any) => (
                  <tr key={o.id}>
                    <td className="num">{fmtDateTime(o.dateTime)}</td>
                    <td>{label(o.type)}</td>
                    <td>{label(o.sector)}</td>
                    <td>{o.description || "—"}</td>
                    <td>{o.actionTaken || "—"}</td>
                    <td>{o.registeredBy || "—"}</td>
                  </tr>
                ))}
                {!occurrences.length && <tr><td colSpan={6} className="empty">Nenhuma ocorrência vinculada ao paciente no período.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
