/** Laboratorio: comportamiento común + cuaderno gratuito de siete días. */
import "./common.js";
import "./notebook.js";
import './quick-lab.js';

// El enlace al cuaderno también funciona al recargar la página con el ancla.
if (location.hash === "#laboratorio") {
  document.querySelector(".legacy-lab").open = true;
  document.getElementById("laboratorio").scrollIntoView({ behavior: "instant" });
}
