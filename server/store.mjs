// Documents by collection and id. Firestore when deployed, memory in tests.
const copy = x => (x === undefined ? undefined : structuredClone(x));

export class MemoryStore {
  #all = new Map();
  #col(name) {
    if (!this.#all.has(name)) this.#all.set(name, new Map());
    return this.#all.get(name);
  }
  async get(col, id) { return copy(this.#col(col).get(id)); }
  async set(col, id, data) { this.#col(col).set(id, copy(data)); }
  async del(col, id) { this.#col(col).delete(id); }
  async list(col, fields) {
    return [...this.#col(col)].map(([id, d]) => ({ id, ...copy(fields ? pick(d, fields) : d) }));
  }
  async tx(work) {
    const writes = [];
    const result = await work({
      get: (c, id) => this.get(c, id),
      set: (c, id, d) => writes.push([c, id, copy(d)]),
      del: (c, id) => writes.push([c, id]),
    });
    for (const [c, id, d] of writes) d === undefined ? this.#col(c).delete(id) : this.#col(c).set(id, d);
    return result;
  }
}
const pick = (d, fields) => Object.fromEntries(fields.filter(f => f in d).map(f => [f, d[f]]));

export async function firestore({ project, database }) {
  const { Firestore } = await import('@google-cloud/firestore');
  const db = new Firestore({ projectId: project, databaseId: database, ignoreUndefinedProperties: true });
  const ref = (c, id) => db.collection(c).doc(id);
  return {
    get: async (c, id) => (await ref(c, id).get()).data(),
    set: async (c, id, d) => { await ref(c, id).set(d); },
    del: async (c, id) => { await ref(c, id).delete(); },
    list: async (c, fields) => {
      const query = fields ? db.collection(c).select(...fields) : db.collection(c);
      return (await query.limit(1000).get()).docs.map(d => ({ id: d.id, ...d.data() }));
    },
    tx: work => db.runTransaction(t => work({
      get: async (c, id) => (await t.get(ref(c, id))).data(),
      set: (c, id, d) => { t.set(ref(c, id), d); },
      del: (c, id) => { t.delete(ref(c, id)); },
    })),
  };
}
