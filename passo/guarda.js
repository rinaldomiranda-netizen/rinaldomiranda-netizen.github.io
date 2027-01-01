/* Guarda tudo no próprio aparelho (IndexedDB). Nada é enviado para a internet. */
const Guarda = (() => {
  let db = null; const M = new Map();
  const abre = () => new Promise((ok) => { try { const r = indexedDB.open('passo-a-passo', 1); r.onupgradeneeded = () => { r.result.createObjectStore('dados'); r.result.createObjectStore('midia'); }; r.onsuccess = () => { db = r.result; ok(1); }; r.onerror = () => ok(0); r.onblocked = () => ok(0); } catch (x) { ok(0); } });
  const faz = (loja, modo, f) => new Promise((ok, no) => { if (!db) return no(new Error('sem banco')); const t = db.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
  const midiaUrl = new Map();
  const poe = (k, b) => { if (midiaUrl.has(k)) URL.revokeObjectURL(midiaUrl.get(k)); if (b) { M.set(k, b); midiaUrl.set(k, URL.createObjectURL(b)); } else { M.delete(k); midiaUrl.delete(k); } };
  return {
    async inicia() { if (!(await abre())) return null; try { const ks = await faz('midia', 'readonly', (s) => s.getAllKeys()), vs = await faz('midia', 'readonly', (s) => s.getAll()); ks.forEach((k, i) => poe(k, vs[i])); navigator.storage?.persist?.().catch(() => {}); return await faz('dados', 'readonly', (s) => s.get('estado')); } catch (x) { return null; } },
    get firme() { return !!db; },
    salva: (e) => faz('dados', 'readwrite', (s) => s.put(JSON.parse(JSON.stringify(e)), 'estado')),
    url: (k) => midiaUrl.get(k), blob: (k) => M.get(k), chaves: () => [...M.keys()],
    async midia(k, b) { poe(k, b); await faz('midia', 'readwrite', (s) => (b ? s.put(b, k) : s.delete(k))); },
    async limpaMidia() { for (const k of [...M.keys()]) poe(k, null); await faz('midia', 'readwrite', (s) => s.clear()); },
  };
})();
