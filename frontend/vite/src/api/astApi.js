const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`[${res.status}] ${detail}`);
  }
  return res.json();
}

// ── Fetchers para SWR ────────────────────────────────────────────────────────
export const fetcher = (url) => fetch(`${API}${url}`).then((r) => r.json());

// ── CRUD helpers directos ────────────────────────────────────────────────────
export const getUsuarios = (limit = 200) => apiFetch(`/usuarios/?limit=${limit}`);
export const getActividades = (limit = 500) => apiFetch(`/actividades/?limit=${limit}`);
export const getConceptos = (limit = 500) => apiFetch(`/conceptos/?limit=${limit}`);
export const getASTRegistros = (limit = 2000) => apiFetch(`/ast/?limit=${limit}`);

export const sincronizarActividades = (usuario_id) =>
  apiFetch('/automacion/sincronizar-actividades', {
    method: 'POST',
    body: JSON.stringify({ usuario_id })
  });

export const cargarHoras = (fecha = null) =>
  apiFetch('/automacion/cargar-horas', {
    method: 'POST',
    body: JSON.stringify({ fecha })
  });

export const getEjecuciones = (limit = 50) =>
  apiFetch(`/automacion/ejecuciones?limit=${limit}`);

export default { fetcher, getUsuarios, getActividades, getConceptos, getASTRegistros };
