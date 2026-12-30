"use client";
import { useState } from "react";
import Icon from "@/components/Icon";
import { api, docType, fmtAge, fmtDate, label, maskDocument } from "@/lib/api";

const SECTORS = ["CLINICA_MEDICA", "CLINICA_CIRURGICA", "VERMELHA", "UTI", "MATERNIDADE", "PEDIATRIA", "AMBULATORIO", "OUTRO"];

/**
 * Quadro com os dados do paciente consultado pelo CPF/CNS, com botão para
 * editar nome, data de nascimento, cidade, enfermaria/leito e observações no
 * próprio cadastro. A idade é sempre calculada a partir da data de nascimento.
 */
export default function PatientInfoBox({
  patient,
  onUpdated,
  onMessage,
  onError,
}: {
  patient: any;
  onUpdated?: (patient: any) => void;
  onMessage?: (msg: string) => void;
  onError?: (msg: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", birthDate: "", city: "", ward: "", bed: "", notes: "" });
  const [saving, setSaving] = useState(false);

  function startEdit() {
    if (!patient) return;
    setForm({
      name: patient.name || "",
      birthDate: patient.birthDate || "",
      city: patient.city || "",
      ward: patient.ward || "CLINICA_MEDICA",
      bed: patient.bed || "",
      notes: patient.notes || "",
    });
    setEditing(true);
  }

  function keyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setEditing(false);
    }
  }

  async function save() {
    if (!patient?.cpf) return;
    onError?.("");
    onMessage?.("");
    if (!form.name.trim()) {
      onError?.("Informe o nome do paciente.");
      return;
    }
    setSaving(true);
    try {
      const saved: any = await api.post("/patients", {
        cpf: patient.cpf,
        name: form.name.trim(),
        birthDate: form.birthDate || null,
        city: form.city.trim(),
        ward: form.ward || "",
        bed: form.bed.trim(),
        notes: form.notes.trim(),
      });
      setEditing(false);
      onUpdated?.(saved);
      onMessage?.("Dados do paciente atualizados.");
    } catch (e: any) {
      onError?.(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="patient-box">
      <div className="patient-box-head">
        <h3 className="patient-box-title"><Icon name="user" size={15} /> Dados do paciente</h3>
        {!editing && (
          <button type="button" className="btn btn-light btn-sm" onClick={startEdit}>
            <Icon name="edit" size={14} />
            Editar paciente
          </button>
        )}
      </div>
      {editing ? (
        <div className="patient-box-edit">
          <div className="grid-form">
            <div className="field">
              <label htmlFor="pb-edit-name">Nome completo</label>
              <input
                id="pb-edit-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={keyDown}
                autoFocus
              />
            </div>
            <div className="field">
              <label htmlFor="pb-edit-birth">Data de nascimento</label>
              <input
                id="pb-edit-birth"
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                onKeyDown={keyDown}
              />
              {form.birthDate && <div className="field-hint">Idade calculada: {fmtAge(form.birthDate) || "—"}</div>}
            </div>
            <div className="field">
              <label htmlFor="pb-edit-city">Cidade</label>
              <input
                id="pb-edit-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                onKeyDown={keyDown}
              />
            </div>
            <div className="field">
              <label htmlFor="pb-edit-ward">Enfermaria / setor</label>
              <select
                id="pb-edit-ward"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                onKeyDown={keyDown}
              >
                {SECTORS.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pb-edit-bed">Leito nº</label>
              <input
                id="pb-edit-bed"
                value={form.bed}
                onChange={(e) => setForm({ ...form, bed: e.target.value })}
                onKeyDown={keyDown}
              />
            </div>
            <div className="field">
              <label htmlFor="pb-edit-notes">Observações</label>
              <input
                id="pb-edit-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                onKeyDown={keyDown}
              />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
              <Icon name="save" size={14} />
              {saving ? "Salvando..." : "Salvar dados do paciente"}
            </button>
            <button type="button" className="btn btn-light btn-sm" onClick={() => setEditing(false)} disabled={saving}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="patient-box-grid">
          <div className="patient-box-item"><span>Nome</span><strong>{patient.name || "—"}</strong></div>
          <div className="patient-box-item"><span>{docType(patient.cpf)}</span><strong>{maskDocument(patient.cpf)}</strong></div>
          <div className="patient-box-item"><span>Data de nascimento</span><strong>{patient.birthDate ? fmtDate(patient.birthDate) : "—"}</strong></div>
          <div className="patient-box-item"><span>Idade</span><strong>{fmtAge(patient.birthDate) || "—"}</strong></div>
          <div className="patient-box-item"><span>Cidade</span><strong>{patient.city || "—"}</strong></div>
          <div className="patient-box-item"><span>Enfermaria / setor</span><strong>{patient.ward ? label(patient.ward) : "—"}</strong></div>
          <div className="patient-box-item"><span>Leito</span><strong>{patient.bed || "—"}</strong></div>
          {patient.notes ? (
            <div className="patient-box-item"><span>Observações</span><strong>{patient.notes}</strong></div>
          ) : null}
        </div>
      )}
    </div>
  );
}
