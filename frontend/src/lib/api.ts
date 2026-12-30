export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:8080/api';

const TOKEN_KEY = 'hrcr-token';
const USER_KEY = 'hrcr-user';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}
export function setSession(token: string, user: any) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
}
export function getStoredUser(): any {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(window.localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
}
export function clearSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

function errorMessage(status: number, body: string) {
  try {
    const parsed = JSON.parse(body);
    if (parsed && parsed.message) return String(parsed.message);
  } catch {}
  return body || `Erro ${status}`;
}

async function req(path: string, init?: RequestInit) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    clearSession();
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }
  }
  if (!res.ok) {
    const t = await res.text();
    throw new Error(errorMessage(res.status, t));
  }
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

export const api = {
  get: (p: string) => req(p),
  post: (p: string, body: any) => req(p, { method: 'POST', body: JSON.stringify(body) }),
  put: (p: string, body?: any) => req(p, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  del: (p: string) => req(p, { method: 'DELETE' }),
};

export const labels: Record<string, string> = {
  PACIENTE: 'Paciente', VISITANTE: 'Visitante', ACOMPANHANTE: 'Acompanhante', FORNECEDOR: 'Fornecedor', AUTORIDADE: 'Autoridade',
  DIRECAO_GERAL: 'Direção Geral', DIRECAO_TECNICA: 'Direção Técnica', JURIDICO: 'Jurídico', EQUIPE_MEDICA_PLANTONISTA: 'Equipe médica plantonista', SERVICO_SOCIAL: 'Serviço Social', NAO_APLICAVEL: 'N/A',
  CLINICA_MEDICA: 'Clínica Médica', CLINICA_CIRURGICA: 'Clínica Cirúrgica', VERMELHA: 'Vermelha', UTI: 'UTI', MATERNIDADE: 'Maternidade', PEDIATRIA: 'Pediatria', AMBULATORIO: 'Ambulatório', OUTRO: 'Outro',
  MANHA_14_15: '14h às 15h', NOITE_19_20: '19h às 20h', UTI_15_1530: 'UTI 15h às 15h30', EXCECAO: 'Exceção',
  MANHA_07_09: '07h às 09h', NOITE_18_20: '18h às 20h',
  CONFLITO: 'Conflito', FALHA_CREDENCIAL: 'Falha de credencial', QUEIXA_PRIVACIDADE: 'Queixa de privacidade',
  DENTRO: 'Dentro', SAIU: 'Saiu',
};

export function label(v?: string | null) { return v ? (labels[v] || v) : '-'; }
export function fmtDateTime(v?: string | null) {
  if (!v) return '-';
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString('pt-BR');
}
export function fmtDate(v?: string | null) {
  if (!v) return '-';
  const [y,m,d] = v.split('T')[0].split('-');
  return `${d}/${m}/${y}`;
}
export function todayISO() { return new Date().toISOString().slice(0,10); }
export function monthStartISO() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0,10); }

export function onlyDigits(v?: string | null) { return (v || "").replace(/\D/g, ""); }
export function docType(v?: string | null) { return onlyDigits(v).length === 15 ? "CNS" : "CPF"; }
/** Confere se o documento do paciente tem a quantidade exata de números do tipo escolhido (CPF = 11, CNS = 15). */
export function patientDocComplete(v: string | null | undefined, type?: string) {
  const d = onlyDigits(v);
  const expected = (type || docType(v)) === "CNS" ? 15 : 11;
  return d.length === expected;
}
/** Calcula a idade em anos completos a partir da data de nascimento (YYYY-MM-DD). */
export function calcAge(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const parts = String(birthDate).slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = parts;
  const birth = new Date(y, m - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== m - 1 || birth.getDate() !== d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}
/** Idade por extenso (ex.: "34 anos"); vazio quando a data de nascimento não foi informada. */
export function fmtAge(birthDate?: string | null) {
  const age = calcAge(birthDate);
  if (age == null) return "";
  return `${age} ${age === 1 ? "ano" : "anos"}`;
}
export function maskCpf(v?: string | null) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}
export function maskCns(v?: string | null) {
  const d = onlyDigits(v).slice(0, 15);
  return d
    .replace(/^(\d{3})(\d)/, "$1 $2")
    .replace(/^(\d{3}) (\d{4})(\d)/, "$1 $2 $3")
    .replace(/^(\d{3}) (\d{4}) (\d{4})(\d)/, "$1 $2 $3 $4");
}
/** Máscara de CNPJ: 00.000.000/0000-00 (limita a 14 números). */
export function maskCnpj(v?: string | null) {
  const d = onlyDigits(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3/$4")
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, "$1.$2.$3/$4-$5");
}
/** CNPJ exige exatamente 14 números. */
export function cnpjComplete(v?: string | null) { return onlyDigits(v).length === 14; }
/** Formata CPF (11 dígitos) ou CNS (15 dígitos) conforme a quantidade de dígitos. */
export function maskDocument(v?: string | null) {
  const d = onlyDigits(v);
  return d.length > 11 ? maskCns(d) : maskCpf(d);
}

