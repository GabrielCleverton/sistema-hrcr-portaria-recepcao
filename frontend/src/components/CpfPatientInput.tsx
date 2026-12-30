"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { api, maskCns, maskCpf, onlyDigits } from "@/lib/api";

export type PatientDocType = "CPF" | "CNS";

/**
 * Campo de identificação do paciente com escolha do documento por checkbox
 * (CPF = 11 números / CNS = 15 números) e consulta automática no cadastro.
 * Valida a quantidade de números e bloqueia o envio do formulário se estiver incorreta.
 */
export default function CpfPatientInput({
  id,
  value,
  onChange,
  onFound,
  onNotFound,
  onDocTypeChange,
  required,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  onFound?: (patient: any) => void;
  onNotFound?: (document: string) => void;
  onDocTypeChange?: (type: PatientDocType) => void;
  required?: boolean;
}) {
  const [docType, setDocType] = useState<PatientDocType>(() => (onlyDigits(value).length > 11 ? "CNS" : "CPF"));
  const [status, setStatus] = useState<"idle" | "loading" | "found" | "new" | "incomplete">("idle");
  const [patient, setPatient] = useState<any>(null);
  const lastEmitted = useRef<string | null>(null);

  const expected = docType === "CPF" ? 11 : 15;
  const digits = onlyDigits(value);
  const missing = digits.length > 0 && digits.length < expected ? expected - digits.length : 0;
  const incomplete = digits.length > 0 && digits.length !== expected;

  // Sincroniza o tipo quando o valor é preenchido de fora (ex.: paciente escolhido na busca).
  useEffect(() => {
    if (value === lastEmitted.current) return;
    const d = onlyDigits(value);
    if (d.length === 0) {
      setDocType("CPF");
      setStatus("idle");
      setPatient(null);
      onDocTypeChange?.("CPF");
    } else if (d.length === 15) {
      setDocType("CNS");
      onDocTypeChange?.("CNS");
    } else if (d.length === 11) {
      setDocType("CPF");
      onDocTypeChange?.("CPF");
    }
  }, [value]);

  useEffect(() => {
    const d = onlyDigits(value);
    if (d.length !== expected) {
      setPatient(null);
      setStatus(d.length === 0 ? "idle" : "incomplete");
      return;
    }
    let active = true;
    setStatus("loading");
    api
      .get(`/patients/${d}`)
      .then((p: any) => {
        if (!active) return;
        setPatient(p);
        setStatus("found");
        onFound?.(p);
      })
      .catch(() => {
        if (!active) return;
        setPatient(null);
        setStatus("new");
        onNotFound?.(d);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, docType, expected]);

  function handleChange(raw: string) {
    const masked = docType === "CPF" ? maskCpf(raw) : maskCns(raw);
    lastEmitted.current = masked;
    onChange(masked);
  }

  function changeDocType(type: PatientDocType) {
    if (type === docType) return;
    setDocType(type);
    onDocTypeChange?.(type);
    setPatient(null);
    setStatus("idle");
    lastEmitted.current = "";
    onChange("");
  }

  const pattern = docType === "CPF"
    ? "[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}"
    : "[0-9]{3} [0-9]{4} [0-9]{4} [0-9]{4}";
  const title = docType === "CPF"
    ? "Informe os 11 números do CPF (000.000.000-00)"
    : "Informe os 15 números do CNS (000 0000 0000 0000)";

  return (
    <div>
      <label htmlFor={id}>CPF ou Cartão do Paciente (CNS){required ? " *" : ""}</label>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
          <input
            type="checkbox"
            checked={docType === "CPF"}
            onChange={() => changeDocType("CPF")}
          />
          <span style={{ fontWeight: 600, fontSize: 13 }}>CPF (11 números)</span>
        </label>
        <label className="checkbox" style={{ padding: "6px 10px", flex: 1, marginBottom: 0 }}>
          <input
            type="checkbox"
            checked={docType === "CNS"}
            onChange={() => changeDocType("CNS")}
          />
          <span style={{ fontWeight: 600, fontSize: 13 }}>CNS (15 números)</span>
        </label>
      </div>
      <input
        id={id}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        inputMode="numeric"
        placeholder={docType === "CPF" ? "000.000.000-00" : "000 0000 0000 0000"}
        autoComplete="off"
        required={required}
        pattern={pattern}
        title={title}
        aria-invalid={incomplete}
      />
      {incomplete && (
        <div className="field-hint" style={{ color: "var(--red)", display: "flex", alignItems: "center", gap: 5 }}>
          <Icon name="alert" size={12} />
          {docType === "CPF"
            ? `CPF incompleto: informe os 11 números (faltam ${missing}).`
            : `CNS incompleto: informe os 15 números (faltam ${missing}).`}
        </div>
      )}
      {status === "loading" && (
        <div className="field-hint" style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Icon name="refresh" size={12} /> Consultando cadastro...
        </div>
      )}
      {status === "found" && (
        <div className="field-hint" style={{ color: "var(--green)", display: "flex", alignItems: "center", gap: 5 }}>
          <Icon name="checkCircle" size={12} /> Paciente cadastrado: {patient?.name}
        </div>
      )}
      {status === "new" && (
        <div className="field-hint" style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <Icon name="info" size={12} /> {docType} sem cadastro — o paciente será criado automaticamente ao salvar.
        </div>
      )}
    </div>
  );
}
