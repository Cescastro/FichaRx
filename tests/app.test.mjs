// Pruebas sin dependencias: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const payload = JSON.parse(readFileSync(new URL('dataset_final.json', ROOT), 'utf-8'));

const { normalizar }                 = await import(new URL('js/utils/normalizer.js', ROOT));
const { Medicamento }                = await import(new URL('js/domain/Medicamento.js', ROOT));
const { CATEGORIAS }                 = await import(new URL('js/domain/Categorias.js', ROOT));
const { BusquedaService }            = await import(new URL('js/application/BusquedaService.js', ROOT));
const { JsonMedicamentosRepository } = await import(new URL('js/infrastructure/JsonMedicamentosRepository.js', ROOT));
const { LocalStorageHistorialRepo }  = await import(new URL('js/infrastructure/LocalStorageHistorialRepo.js', ROOT));

function storageFalso(inicial = {}) {
  const datos = { ...inicial };
  globalThis.localStorage = {
    getItem: k => datos[k] ?? null,
    setItem: (k, v) => { datos[k] = v; },
    removeItem: k => { delete datos[k]; },
  };
  return datos;
}

test('normalizar quita acentos, pasa a mayúsculas y recorta', () => {
  assert.equal(normalizar('  Ácido Fólico '), 'ACIDO FOLICO');
  assert.equal(normalizar(null), '');
});

test('dataset: forma { meta, medicamentos } con ids únicos y nombre', () => {
  assert.equal(payload.meta.manual, 'FO-SF-20');
  assert.equal(payload.meta.total, payload.medicamentos.length);
  const ids = payload.medicamentos.map(m => m.id);
  assert.equal(new Set(ids).size, ids.length, 'ids duplicados');
  for (const m of payload.medicamentos) {
    assert.match(m.id, /^med-[0-9a-f]{10}$/);
    assert.ok(m.nombre_generico || m.nombre_base, `${m.id} sin nombre`);
  }
});

test('repositorio: acepta objeto o lista y busca por id', async () => {
  const repo = new JsonMedicamentosRepository(async () => payload);
  const lista = await repo.load();
  assert.equal(lista.length, payload.medicamentos.length);
  assert.equal(repo.meta.version, payload.meta.version);
  assert.equal(repo.getById(lista[0].id), lista[0]);
  assert.equal(repo.getById('med-inexistente'), null);

  const plano = new JsonMedicamentosRepository(async () => payload.medicamentos);
  await plano.load();
  assert.equal(plano.meta, null);
});

test('repositorio: propaga el error de la fuente', async () => {
  const repo = new JsonMedicamentosRepository(async () => { throw new Error('sin red'); });
  await assert.rejects(repo.load(), /sin red/);
});

test('búsqueda: tolera acentos y mayúsculas, exige todos los tokens, máx. 40', async () => {
  const repo = new JsonMedicamentosRepository(async () => payload);
  const meds = await repo.load();
  const svc = new BusquedaService();
  svc.indexar(meds);
  const { items: res } = svc.buscar('paracetamol');
  assert.ok(res.length > 0);
  assert.match(repo.getById(res[0].id).nombre, /PARACETAMOL/i);
  assert.deepEqual(svc.buscar('PARACETAMOL').items.map(r => r.id), res.map(r => r.id));
  assert.deepEqual(svc.buscar('').items, []);
  assert.equal(svc.buscar('paracetamol zzzzinexistente').total, 0);
  const amplia = svc.buscar('a');
  assert.equal(amplia.items.length, 40);
  assert.ok(amplia.total > 40, 'total debe reflejar las coincidencias reales, no el tope');
});

test('categorías: alto riesgo coincide con el flag del dataset', async () => {
  const repo = new JsonMedicamentosRepository(async () => payload);
  const meds = await repo.load();
  const esperado = payload.medicamentos.filter(m => m.alto_riesgo).length;
  assert.equal(meds.filter(CATEGORIAS.alto_riesgo.test).length, esperado);
});

test('Medicamento: nombre y subtítulo con valores por defecto', () => {
  const m = new Medicamento({ id: 'med-x', nombre_base: 'X' });
  assert.equal(m.nombre, 'X');
  assert.equal(m.subtitulo, 'Información consolidada del manual');
  assert.equal(m.esAltoRiesgo, false);
  assert.equal(m.tieneInfoPaciente, false);
});

test('historial: guarda ids, sin repetidos, máx. 5, y descarta la clave y valores antiguos', () => {
  const datos = storageFalso({ medicheck_historial: '[3,4]', fichaRx_historial_v2: '[7,"med-a"]' });
  const h = new LocalStorageHistorialRepo();
  assert.equal(datos.medicheck_historial, undefined);
  assert.deepEqual(h.get(), ['med-a']);
  for (const id of ['med-1', 'med-2', 'med-3', 'med-4', 'med-5', 'med-1']) h.guardar(id);
  assert.deepEqual(h.get(), ['med-1', 'med-5', 'med-4', 'med-3', 'med-2']);
  h.limpiar();
  assert.deepEqual(h.get(), []);
});
