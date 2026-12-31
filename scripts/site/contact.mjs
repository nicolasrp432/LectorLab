// Public sales line only. Accept an international number or the official short link.
const business = process.env.LECTORLAB_WHATSAPP || "";

export function contactUrl(message, account = business) {
  const value = account.trim();
  if (!value) {
    return "mailto:pedidos@lectorlab.space?subject=Despu%C3%A9s%20de%20leer&body=" + encodeURIComponent(message);
  }
  if (/^https:\/\/wa\.me\/message\/[A-Za-z0-9]+\/?$/.test(value)) return value;
  const phone = value.replace(/^https:\/\/wa\.me\//, "").replace(/[ ()-]/g, "").replace(/^\+|\/$/g, "");
  if (!/^[1-9]\d{7,14}$/.test(phone) || (phone.startsWith("34") && phone.length !== 11)) {
    throw new Error("LECTORLAB_WHATSAPP: indica el número internacional de ventas o el enlace wa.me oficial");
  }
  return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
}

export function contact(position, price) {
  const questions = {
    benefits: "¿Me enseñáis una muestra y cómo se usa con un libro que ya tengo?",
    order: "¿Cómo se activan los 12 meses de Premium y cuándo empiezan los 30 días de Academia?",
    footer: "¿Me contáis qué incluye y cómo empiezo?",
  };
  const url = contactUrl("¡Hola, LectorLab! Me interesa Después de leer (" + price + "). " + questions[position]);
  const wa = url.startsWith("https://wa.me/");
  const label = position === "footer" ? (wa ? "WhatsApp de LectorLab" : "Consultar por correo")
    : (position === "order" ? "Dudas de acceso" : "Pedir una muestra") + (wa ? " por WhatsApp" : " por correo");
  return `<a class="pack-inquiry" data-inquiry="${position}" href="${url.replaceAll("&", "&amp;")}"${wa ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label} ↗</a>`;
}
