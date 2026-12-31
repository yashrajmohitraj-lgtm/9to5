export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (typeof value === "function") node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(
    ...children.flat(Infinity).filter((x) => x != null && x !== false),
  );
  return node;
}
export const button = (label, onclick, cls = "", attrs = {}) =>
  el("button", { type: "button", class: cls, onclick, ...attrs }, label);
export const link = (href, label, cls = "", attrs = {}) =>
  el("a", { href, class: cls, ...attrs }, label);
export function menu(name, values, current, choose, labels = values) {
  return el(
    "select",
    { "aria-label": name, onchange: (e) => choose(e.target.value) },
    values.map((v, i) =>
      el("option", { value: v, selected: v === current }, labels[i]),
    ),
  );
}
export function stored(key) {
  try {
    const a = JSON.parse(localStorage[key]);
    if (Array.isArray(a)) return a.filter((x) => typeof x === "string");
  } catch {}
  return [];
}
export function remember(key, id) {
  localStorage[key] = JSON.stringify(
    [id, ...stored(key).filter((x) => x !== id)].slice(0, 24),
  );
}
export const json = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error("Unavailable");
  return r.json();
};
