// Trazabilidad análisis <-> código del CU 28.
// 1) DC: clases, atributos, operaciones (nombre, visibilidad, cantidad y nombre de parámetros).
// 2) DS: cada mensaje existe como operación del receptor con los mismos parámetros, y está en el DC.
const fs = require("fs");
const path = require("path");
const raiz = process.argv[2] ?? path.join(__dirname, "..");
const leer = (r) => fs.readFileSync(path.join(raiz, r), "utf8");
const params = (texto) => texto.split(",").map((p) => p.trim()).filter(Boolean).map((p) => p.split(/[:=\s]/)[0].replace(/^\.\.\./, ""));

// ---------- DC ----------
const dc = {};
const puml = leer("analisis/DiagramaDeClases.puml");
for (const m of puml.matchAll(/^(?:abstract\s+)?class\s+(\w+)[^{]*\{([\s\S]*?)^\}/gm)) {
  const atributos = [], metodos = {};
  for (const linea of m[2].split("\n").map((l) => l.trim()).filter(Boolean)) {
    const mm = linea.match(/^([+\-#])\s*(\w+)\s*(?:\(([^)]*)\))?/);
    if (!mm) continue;
    if (linea.includes("(")) metodos[mm[2]] = { visibilidad: mm[1], params: params(mm[3] ?? "") };
    else atributos.push(mm[2]);
  }
  dc[m[1]] = { atributos, metodos };
}
const padreDC = {};
for (const m of puml.matchAll(/^(\w+)\s+-\w*-?\|>\s+(\w+)/gm)) padreDC[m[1]] = m[2];
for (const m of puml.matchAll(/^(\w+)\s+<\|-\w*-\s+(\w+)/gm)) padreDC[m[2]] = m[1];

// ---------- Código ----------
const codigo = {};
for (const dir of ["clases", "gestor", "pantalla"]) {
  for (const f of fs.readdirSync(path.join(raiz, dir)).filter((f) => f.endsWith(".js"))) {
    const src = leer(`${dir}/${f}`);
    for (const m of src.matchAll(/^class\s+(\w+)(?:\s+extends\s+(\w+))?\s*\{([\s\S]*?)^\}/gm)) {
      const cuerpo = m[3];
      const campos = [...cuerpo.matchAll(/^  #(\w+)(?:\s*=[^;]*)?;/gm)].map((x) => x[1]);
      const metodos = {};
      for (const x of cuerpo.matchAll(/^  (?:static\s+)?(?:async\s+)?(#?\w+)\s*\(([^)]*)\)\s*\{/gm)) {
        const privado = x[1].startsWith("#");
        const nombre = x[1].replace(/^#/, "");
        metodos[nombre === "constructor" ? "new" : nombre] = { privado, params: params(x[2]) };
      }
      codigo[m[1]] = { campos, metodos, padre: m[2], archivo: `${dir}/${f}` };
    }
  }
}
const buscarMetodo = (clase, nombre) => {
  for (let c = clase; c && codigo[c]; c = codigo[c].padre) if (codigo[c].metodos[nombre]) return codigo[c].metodos[nombre];
  return null;
};
const buscarDC = (clase, nombre) => {
  for (let c = clase; c && dc[c]; c = padreDC[c]) if (dc[c].metodos[nombre]) return dc[c].metodos[nombre];
  return null;
};

let problemas = 0;
const fallo = (texto) => { console.log(`  ✗ ${texto}`); problemas++; };

console.log("== DC -> código ==");
for (const [clase, { atributos, metodos }] of Object.entries(dc)) {
  const c = codigo[clase];
  if (!c) { fallo(`${clase}: no existe en el código`); continue; }
  const antes = problemas;
  for (const a of atributos) if (!c.campos.includes(a)) fallo(`${clase}.${a}: atributo ausente`);
  for (const [n, op] of Object.entries(metodos)) {
    const mc = n === "new" ? (c.metodos.new ?? { privado: false, params: [] }) : c.metodos[n];
    if (!mc) { fallo(`${clase}.${n}(): operación ausente`); continue; }
    if ((op.visibilidad === "-") !== mc.privado) fallo(`${clase}.${n}(): visibilidad ${op.visibilidad} y en código ${mc.privado ? "#privado" : "público"}`);
    if (op.params.join(",") !== mc.params.join(",")) fallo(`${clase}.${n}(${op.params}) ≠ código (${mc.params})`);
  }
  const extras = Object.entries(c.metodos)
    .filter(([n, m]) => !m.privado && n !== "new" && n !== "getDatosPersistencia" && !buscarDC(clase, n))
    .map(([n]) => n);
  console.log(`${problemas === antes ? "✓" : "✗"} ${clase.padEnd(34)} ${c.archivo}${extras.length ? `  (públicos fuera del DC: ${extras.join(", ")})` : ""}`);
}
const sinDC = Object.keys(codigo).filter((k) => !dc[k]);
console.log(`Clases del código fuera del DC: ${sinDC.join(", ") || "ninguna"}`);

// ---------- DS ----------
console.log("\n== DS -> receptor (código y DC) ==");
const ds = leer("analisis/DiagramaDeSecuencia.puml");
const clasePorAlias = {};
for (const m of ds.matchAll(/^(?:actor|boundary|control|entity|participant)\s+"([^"]+)"\s+as\s+(\w+)/gm)) {
  clasePorAlias[m[2]] = m[1].includes(":") && !m[1].startsWith("CU ") ? m[1].split(":")[1].trim() : null;
}
let mensajes = 0;
for (const m of ds.matchAll(/^\s*(\w+)\s+-{1,2}>\s+(\w+)\s*:\s*(.+)$/gm)) {
  const [, , destino, texto] = m;
  const op = texto.replace(/^~?\*/, "").replace(/<<\w+>>\s*/, "").match(/^(\w+)\(([^)]*)\)/);
  if (!op) continue;
  mensajes++;
  const clase = clasePorAlias[destino];
  if (!clase) {
    if (destino === "Notificar") {
      const src = leer("gestor/CU29NotificarRecepcionBolsin.js");
      const f = src.match(new RegExp(`function ${op[1]}\\(([^)]*)\\)`));
      if (!f || params(f[1]).join() !== params(op[2]).join()) fallo(`CU 29: ${op[1]}(${params(op[2])}) no coincide`);
    }
    continue;
  }
  const mc = buscarMetodo(clase, op[1]);
  const esperados = params(op[2]);
  if (!mc) fallo(`${clase}.${op[1]}(): mensaje del DS sin operación en el código`);
  else if (mc.params.join() !== esperados.join()) fallo(`${clase}.${op[1]}(${esperados}) en el DS ≠ código (${mc.params})`);
  if (!buscarDC(clase, op[1])) fallo(`${clase}.${op[1]}(): mensaje del DS sin operación en el DC`);
}
console.log(`Mensajes del DS verificados: ${mensajes}`);
console.log(`\nClases del DC: ${Object.keys(dc).length} · diferencias: ${problemas}`);
process.exitCode = problemas ? 1 : 0;
