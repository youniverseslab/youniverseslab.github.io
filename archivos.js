// Dónde se guardan los archivos pesados: el ejemplo del editor y las herramientas de PDF.
// Ahora la web está en GitHub Pages, así que se sirven desde esta misma web (carpetas editor/ejemplo y convertidor/vendor).
// Si algún día se quiere servirlos desde jsDelivr, basta con poner aquí el usuario u organización de GitHub.
export const GITHUB_USUARIO = "";
export const REPO = "youniverses-archivos";
export const REMOTO = GITHUB_USUARIO ? `https://cdn.jsdelivr.net/gh/${GITHUB_USUARIO}/${REPO}@main/` : "";

/** Prueba primero con la dirección de GitHub y, si falla, con la de esta web. */
export async function conRespaldo(cargar, remoto, local) {
  if (remoto) {
    try { return await cargar(remoto); } catch (e) { console.warn("GitHub no respondió; uso la copia de esta web.", e); }
  }
  return cargar(local);
}
