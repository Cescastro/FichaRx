// Regla de dominio: categorías de acceso rápido y el criterio que define a cada una
export const CATEGORIAS = {
  alto_riesgo:   { label: 'Alto riesgo',   test: m => m.esAltoRiesgo },
  oncologico:    { label: 'Oncológicos',   test: m => m.esOncologico },
  fotosensible:  { label: 'Fotosensibles', test: m => m.esFotosensible },
  multidosis:    { label: 'Multidosis',    test: m => m.esMultidosis },
};
