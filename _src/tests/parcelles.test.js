// node --test _src/tests/parcelles.test.js
const test = require("node:test"), assert = require("node:assert");
const P = require("../../assets/js/parcelles.js");
const carre = (x, y, d) => ({ type: "Polygon", coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
const f = (idu, geometry, contenance) => ({ type: "Feature", geometry, properties: { idu, contenance, section: "AB", numero: "0001", nom_com: "Massy" } });

test("carre : 30 m de côté autour du point", () => {
  const c = P.carre(2.28, 48.73, 15).coordinates[0];
  assert.equal(c.length, 5);
  assert.ok(Math.abs((c[2][1] - c[0][1]) * 110540 - 30) < 0.01);
  assert.ok(Math.abs((c[1][0] - c[0][0]) * 111320 * Math.cos(48.73 * Math.PI / 180) - 30) < 0.01);
});
test("contient : intérieur, extérieur, trou et multipolygone", () => {
  const g = carre(0, 0, 4);
  assert.equal(P.contient(g, [2, 2]), true);
  assert.equal(P.contient(g, [5, 2]), false);
  const troue = { type: "Polygon", coordinates: [g.coordinates[0], carre(1, 1, 2).coordinates[0]] };
  assert.equal(P.contient(troue, [2, 2]), false);
  assert.equal(P.contient({ type: "MultiPolygon", coordinates: [carre(9, 9, 1).coordinates, g.coordinates] }, [2, 2]), true);
});
test("pointInterieur : toujours dans la parcelle, même en L", () => {
  const L = { type: "Polygon", coordinates: [[[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4], [0, 0]]] };
  assert.equal(P.contient(L, P.pointInterieur(L)), true);
});
test("surfaceTotale : 300 + 500 = 800 ; surface absente = inconnue", () => {
  assert.equal(P.surfaceTotale([f("a", null, 300), f("b", null, 500)]), 800);
  assert.equal(P.surfaceTotale([f("a", null, 300), f("b", null, null)]), null);
  assert.equal(P.surfaceTotale([]), null);
});
test("trier : la parcelle sous le point puis la plus proche", () => {
  const loin = f("loin", carre(2.001, 48, 0.0001)), pres = f("pres", carre(2.0002, 48, 0.0001)), sous = f("sous", carre(1.9999, 47.9999, 0.0002));
  assert.deepEqual(P.trier([loin, pres, sous], [2, 48]).map((x) => x.properties.idu), ["sous", "pres", "loin"]);
});
test("chercher : élargit si vide, et une panne n'est pas « aucune parcelle »", async () => {
  let n = 0;
  const r = await P.chercher(2, 48, async () => ({ features: ++n === 1 ? [] : [f("x", carre(2, 48, 0.0001), 10)] }));
  assert.equal(n, 2); assert.equal(r.length, 1);
  assert.deepEqual(await P.chercher(2, 48, async () => ({ features: [] })), []);
  await assert.rejects(P.chercher(2, 48, async () => { throw new Error("HTTP 503"); }));
});
