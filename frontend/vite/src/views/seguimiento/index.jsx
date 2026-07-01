import { useState, useMemo } from 'react';
import useSWR from 'swr';

// material-ui
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// icons
import { IconChevronLeft, IconChevronRight, IconRefresh } from '@tabler/icons-react';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import { fetcher } from 'api/astApi';

// ── Constantes ───────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAY_ABBR = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Parsea un timedelta de la API a segundos.
 * Soporta ISO-8601 duration ("PT2H", "PT6H30M", "PT30M") y número de segundos.
 */
function toSeconds(horas) {
  if (horas == null) return 0;
  if (typeof horas === 'number') return horas;
  // ISO 8601 duration: PT[nH][nM][nS]  (ej. "PT2H", "PT6H30M", "PT90S")
  const iso = String(horas).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?/);
  if (iso) {
    return (parseInt(iso[1] || 0) * 3600)
         + (parseInt(iso[2] || 0) * 60)
         + parseFloat(iso[3] || 0);
  }
  // Fallback: intentar como segundos numéricos en string
  const n = parseFloat(horas);
  return isNaN(n) ? 0 : n;
}

/** Convierte segundos a texto legible: "6h", "6h 30min", "30min" */
function formatHoras(horas) {
  const totalSec = toSeconds(horas);
  if (totalSec <= 0) return '';
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

// ── Sub-componentes ──────────────────────────────────────────────────────────

function CellDot({ registro, actividadNombre, conceptoNombre }) {
  const horasText = formatHoras(registro.horas);
  const tooltipContent = (
    <Box sx={{ p: 1, minWidth: 200 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.82rem', mb: 0.75, lineHeight: 1.3 }}>
        {actividadNombre ?? `Actividad #${registro.actividad_id}`}
      </Typography>
      <Typography variant="body2" sx={{ fontSize: '0.78rem', mb: 0.25 }}>
        <strong>Concepto:</strong> {conceptoNombre ?? `#${registro.concepto_id}`}
      </Typography>
      {horasText && (
        <Typography variant="body2" sx={{ fontSize: '0.78rem', mb: 0.25 }}>
          <strong>Horas:</strong> {horasText}
        </Typography>
      )}
      <Typography
        variant="body2"
        sx={{ mt: 0.75, fontSize: '0.78rem', color: registro.cargado ? 'success.dark' : 'warning.dark', fontWeight: 700 }}
      >
        {registro.cargado ? '✔ Cargado en sistema' : '⏳ Pendiente de carga'}
      </Typography>
    </Box>
  );

  return (
    <Tooltip
      title={tooltipContent}
      arrow
      placement="bottom"
      enterDelay={100}
      leaveDelay={200}
      componentsProps={{
        tooltip: {
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
            '& .MuiTooltip-arrow': { color: 'background.paper' },
            boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            maxWidth: 280,
            p: 0,
          }
        }
      }}
    >
      <Box
        sx={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          bgcolor: registro.cargado ? 'success.main' : 'warning.dark',
          display: 'inline-block',
          m: '2px',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'transform 0.15s',
          '&:hover': { transform: 'scale(1.5)' },
        }}
      />
    </Tooltip>
  );
}

// ── Vista principal ──────────────────────────────────────────────────────────

export default function SeguimientoMensual() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed

  const {
    data: usuarios,
    error: errUsuarios,
    isLoading: loadingUsuarios,
    mutate: reloadAll
  } = useSWR('/usuarios/?limit=200', fetcher);

  const { data: actividades, isLoading: loadingAct } = useSWR('/actividades/?limit=500', fetcher);
  const { data: conceptos, isLoading: loadingCon } = useSWR('/conceptos/?limit=500', fetcher);
  const { data: astAll, isLoading: loadingAst } = useSWR('/ast/?limit=2000', fetcher);

  const isLoading = loadingUsuarios || loadingAct || loadingCon || loadingAst;
  const hasError = errUsuarios;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Lookup maps id → nombre
  const actividadMap = useMemo(() => {
    if (!Array.isArray(actividades)) return {};
    return Object.fromEntries(actividades.map((a) => [a.id, a.nombre]));
  }, [actividades]);

  const conceptoMap = useMemo(() => {
    if (!Array.isArray(conceptos)) return {};
    return Object.fromEntries(conceptos.map((c) => [c.id, c.nombre]));
  }, [conceptos]);

  // Índice: { usuarioId: { day: [registro, ...] } } filtrado por mes/año
  const registroIdx = useMemo(() => {
    if (!Array.isArray(astAll)) return {};
    const idx = {};
    for (const reg of astAll) {
      if (!reg.fecha) continue;
      const [y, m, d] = reg.fecha.split('-').map(Number);
      if (y !== year || m !== month + 1) continue;
      if (!idx[reg.usuario_id]) idx[reg.usuario_id] = {};
      if (!idx[reg.usuario_id][d]) idx[reg.usuario_id][d] = [];
      idx[reg.usuario_id][d].push(reg);
    }
    return idx;
  }, [astAll, year, month]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const isFutureMonth = year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth());

  // ── Header action ─────────────────────────────────────────────────────────
  const headerAction = (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <Tooltip title="Mes anterior">
        <IconButton size="small" onClick={prevMonth}>
          <IconChevronLeft size={18} />
        </IconButton>
      </Tooltip>

      <Typography
        variant="h4"
        sx={{ minWidth: 170, textAlign: 'center', userSelect: 'none', fontWeight: 600 }}
      >
        {MONTH_NAMES[month]} {year}
      </Typography>

      <Tooltip title="Mes siguiente">
        <span>
          <IconButton size="small" onClick={nextMonth} disabled={isFutureMonth}>
            <IconChevronRight size={18} />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Recargar datos">
        <IconButton size="small" onClick={() => reloadAll()} sx={{ ml: 1 }}>
          <IconRefresh size={18} />
        </IconButton>
      </Tooltip>
    </Stack>
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <MainCard title="Seguimiento Mensual de Horas" secondary={headerAction} sx={{ overflow: 'visible' }}>

          {hasError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Error al conectar con la API. Verificá que el backend esté en funcionamiento.
            </Alert>
          )}

          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
              <CircularProgress />
              <Typography variant="body2" sx={{ ml: 2, color: 'text.secondary' }}>
                Cargando datos...
              </Typography>
            </Box>
          ) : (
            <>
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ overflowX: 'auto', borderRadius: 2 }}
              >
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {/* Columna fija: Usuario */}
                      <TableCell
                        sx={{
                          minWidth: 160,
                          fontWeight: 700,
                          position: 'sticky',
                          left: 0,
                          zIndex: 4,
                          bgcolor: 'grey.50',
                          borderRight: '2px solid',
                          borderRightColor: 'divider',
                          fontSize: '0.8rem'
                        }}
                      >
                        Usuario
                      </TableCell>

                      {/* Columnas de días */}
                      {days.map((d) => {
                        const dow = new Date(year, month, d).getDay();
                        const isWeekend = dow === 0 || dow === 6;
                        const isToday =
                          d === now.getDate() &&
                          month === now.getMonth() &&
                          year === now.getFullYear();
                        return (
                          <TableCell
                            key={d}
                            align="center"
                            sx={{
                              minWidth: 34,
                              px: 0.25,
                              py: 0.5,
                              fontWeight: isToday ? 800 : 600,
                              fontSize: '0.7rem',
                              bgcolor: isToday
                                ? 'primary.light'
                                : isWeekend
                                  ? 'action.hover'
                                  : 'grey.50',
                              color: isToday ? 'primary.contrastText' : 'text.primary',
                              borderBottom: isToday ? '2px solid' : undefined,
                              borderBottomColor: 'primary.main'
                            }}
                          >
                            <Box>{d}</Box>
                            <Box sx={{ fontSize: '0.6rem', opacity: 0.7 }}>
                              {DAY_ABBR[dow]}
                            </Box>
                          </TableCell>
                        );
                      })}

                      {/* Columnas resumen */}
                      <TableCell
                        align="center"
                        sx={{ fontWeight: 700, minWidth: 72, fontSize: '0.75rem', bgcolor: 'grey.50' }}
                      >
                        Total hs
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ fontWeight: 700, minWidth: 72, fontSize: '0.75rem', bgcolor: 'grey.50' }}
                      >
                        Pendiente
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {(usuarios ?? []).map((usuario) => {
                      const regPorDia = registroIdx[usuario.id] ?? {};

                      // Totales del mes
                      let totalSec = 0;
                      let pendSec = 0;
                      for (const regs of Object.values(regPorDia)) {
                        for (const r of regs) {
                          const s = toSeconds(r.horas);
                          totalSec += s;
                          if (!r.cargado) pendSec += s;
                        }
                      }

                      return (
                        <TableRow key={usuario.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                          {/* Nombre de usuario fijo */}
                          <TableCell
                            sx={{
                              position: 'sticky',
                              left: 0,
                              bgcolor: 'background.paper',
                              fontWeight: 600,
                              borderRight: '2px solid',
                              borderRightColor: 'divider',
                              zIndex: 1,
                              fontSize: '0.8rem',
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            <Tooltip title={usuario.usuario} placement="right">
                              <span>{usuario.usuario}</span>
                            </Tooltip>
                          </TableCell>

                          {/* Celda por día */}
                          {days.map((d) => {
                            const registros = regPorDia[d] ?? [];
                            const dow = new Date(year, month, d).getDay();
                            const isWeekend = dow === 0 || dow === 6;
                            return (
                              <TableCell
                                key={d}
                                align="center"
                                sx={{
                                  px: 0.25,
                                  py: 0.75,
                                  bgcolor: isWeekend ? 'action.hover' : 'inherit',
                                  verticalAlign: 'middle'
                                }}
                              >
                                <Box
                                  sx={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    justifyContent: 'center',
                                    gap: '1px',
                                    minHeight: 12
                                  }}
                                >
                                  {registros.map((reg) => (
                                    <CellDot
                                      key={reg.id}
                                      registro={reg}
                                      actividadNombre={actividadMap[reg.actividad_id]}
                                      conceptoNombre={conceptoMap[reg.concepto_id]}
                                    />
                                  ))}
                                </Box>
                              </TableCell>
                            );
                          })}

                          {/* Total horas del mes */}
                          <TableCell align="center">
                            <Typography variant="caption" sx={{ fontWeight: 700 }}>
                              {totalSec > 0 ? formatHoras(totalSec) : '—'}
                            </Typography>
                          </TableCell>

                          {/* Horas pendientes */}
                          <TableCell align="center">
                            {pendSec > 0 ? (
                              <Chip
                                label={formatHoras(pendSec)}
                                size="small"
                                color="warning"
                                variant="outlined"
                                sx={{ fontSize: '0.68rem', height: 20, fontWeight: 600 }}
                              />
                            ) : (
                              <Typography variant="caption" color="text.disabled">—</Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {(usuarios ?? []).length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={daysInMonth + 3}
                          align="center"
                          sx={{ py: 6, color: 'text.secondary' }}
                        >
                          No hay usuarios registrados en el sistema.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Leyenda */}
              <Stack
                direction="row"
                spacing={3}
                sx={{ mt: 2, px: 1 }}
                alignItems="center"
                flexWrap="wrap"
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Leyenda:
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'success.main', flexShrink: 0 }} />
                  <Typography variant="caption">Cargado en sistema</Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'warning.dark', flexShrink: 0 }} />
                  <Typography variant="caption">Pendiente de carga</Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: 'primary.light',
                      flexShrink: 0
                    }}
                  />
                  <Typography variant="caption">Día de hoy</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto !important' }}>
                  Hover sobre un punto para ver detalles
                </Typography>
              </Stack>
            </>
          )}
        </MainCard>
      </Grid>
    </Grid>
  );
}
