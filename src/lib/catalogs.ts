// Fixed lists behind the combo boxes. Keep the `value`s in sync with the backend DTOs
// (beneficiaries.dto.ts, appointments.dto.ts, providers.dto.ts).

export interface Option {
  value: string;
  label: string;
}

const toOptions = (labels: Record<string, string>): Option[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

// ── Identity documents (Colombia) ─────────────────────────────────────────────

export const DOCUMENT_ID_LABEL: Record<string, string> = {
  CC: 'Cédula de ciudadanía',
  TI: 'Tarjeta de identidad',
  RC: 'Registro civil',
  CE: 'Cédula de extranjería',
  PA: 'Pasaporte',
  PEP: 'Permiso especial de permanencia (PEP)',
  PPT: 'Permiso por protección temporal (PPT)',
  NIT: 'NIT',
};
export const DOCUMENT_ID_OPTIONS: Option[] = Object.entries(DOCUMENT_ID_LABEL).map(([value, label]) => ({
  value,
  label: value === 'NIT' ? label : `${value} · ${label}`,
}));

// ── Beneficiaries ─────────────────────────────────────────────────────────────

export const RELATIONSHIP_LABEL: Record<string, string> = {
  SELF: 'Yo mismo',
  SPOUSE: 'Cónyuge o pareja',
  CHILD: 'Hijo/a',
  PARENT: 'Padre/madre',
  SIBLING: 'Hermano/a',
  GRANDPARENT: 'Abuelo/a',
  OTHER: 'Otro',
};
export const RELATIONSHIP_OPTIONS = toOptions(RELATIONSHIP_LABEL);

export const REGIME_LABEL: Record<string, string> = {
  CONTRIBUTIVO: 'Contributivo',
  SUBSIDIADO: 'Subsidiado',
  ESPECIAL: 'Especial (Fuerzas Militares, Magisterio, Ecopetrol…)',
  EXCEPCION: 'Excepción',
};
export const REGIME_OPTIONS = toOptions(REGIME_LABEL);

/** Value of the "my EPS is not in the list" option; the form then shows a free-text field. */
export const EPS_OTHER = '__OTHER__';

/** EPS / health insurers operating in Colombia. Not exhaustive: "Otra" lets the user type any other. */
export const EPS_LIST: string[] = [
  'Nueva EPS',
  'EPS Sanitas',
  'EPS SURA',
  'Salud Total EPS',
  'Compensar EPS',
  'Famisanar EPS',
  'Coosalud EPS',
  'Mutual SER',
  'Capital Salud EPS',
  'Asmet Salud',
  'Emssanar',
  'SAVIA Salud EPS',
  'Cajacopi Atlántico',
  'Aliansalud EPS',
  'Salud MÍA',
  'Comfenalco Valle',
  'Comfachocó',
  'Comfaoriente',
  'Comfamiliar Huila',
  'Pijaos Salud EPSI',
  'Dusakawi EPSI',
  'Anas Wayuu EPSI',
  'Mallamas EPSI',
  'AIC EPSI',
  'FOMAG (Magisterio)',
  'Ecopetrol (Dirección de Servicios de Salud)',
  'Sanidad Fuerzas Militares',
  'Sanidad Policía Nacional',
  'Sin EPS / Particular',
];
export const EPS_OPTIONS: Option[] = [
  ...EPS_LIST.map((name) => ({ value: name, label: name })),
  { value: EPS_OTHER, label: 'Otra (escribir el nombre)' },
];

// ── Appointments ──────────────────────────────────────────────────────────────

export const SPECIALTIES: string[] = [
  'Medicina general',
  'Medicina interna',
  'Pediatría',
  'Ginecología y obstetricia',
  'Cardiología',
  'Dermatología',
  'Endocrinología',
  'Gastroenterología',
  'Neumología',
  'Neurología',
  'Oftalmología',
  'Ortopedia y traumatología',
  'Otorrinolaringología',
  'Psiquiatría',
  'Psicología',
  'Reumatología',
  'Urología',
  'Oncología',
  'Nutrición y dietética',
  'Odontología',
  'Fisioterapia',
  'Laboratorio clínico',
  'Imágenes diagnósticas',
  'Vacunación',
  'Urgencias',
];
export const SPECIALTY_OPTIONS: Option[] = SPECIALTIES.map((s) => ({ value: s, label: s }));

export const APPOINTMENT_DURATION_OPTIONS: Option[] = [15, 20, 30, 45, 60, 90, 120].map((m) => ({
  value: String(m),
  label: m < 60 ? `${m} minutos` : m === 60 ? '1 hora' : m === 90 ? '1 hora y media' : `${m / 60} horas`,
}));

// ── Health providers (admin form) ─────────────────────────────────────────────

export const PROVIDER_TYPES: string[] = [
  'Hospital',
  'Clínica',
  'Centro médico',
  'Laboratorio clínico',
  'Centro de imágenes diagnósticas',
  'Centro de especialistas',
  'Farmacia / dispensario',
  'Telemedicina',
];
export const PROVIDER_TYPE_OPTIONS: Option[] = PROVIDER_TYPES.map((t) => ({ value: t, label: t }));

/** Main Colombian cities (suggestions for a <datalist>; any other value is accepted). */
export const CITIES: string[] = [
  'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Cúcuta', 'Bucaramanga', 'Pereira', 'Santa Marta',
  'Ibagué', 'Soacha', 'Villavicencio', 'Bello', 'Manizales', 'Pasto', 'Montería', 'Valledupar', 'Neiva',
  'Armenia', 'Sincelejo', 'Popayán', 'Itagüí', 'Envigado', 'Floridablanca', 'Tunja', 'Riohacha', 'Florencia',
  'Yopal', 'Quibdó', 'Buenaventura', 'Palmira', 'Tuluá', 'Girardot', 'Sogamoso', 'Duitama', 'Barrancabermeja',
  'San Andrés', 'Leticia', 'Mocoa', 'Arauca', 'Virtual',
];
