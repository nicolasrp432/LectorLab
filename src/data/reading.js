// Solo se distribuye el caso gratuito. Las otras lecturas vienen del fichero local.
export const chapterOne = {
  number: "01",
  title: "La pregunta que llegó tarde",
  scene: "El lunes siguiente, Inés pregunta si hay algún problema con el escenario. Nadie levanta la mano. Mientras recogen, Raúl se acerca. «Tiene que venir alguien con una furgoneta». A Inés le entran ganas de preguntarle por qué no lo ha dicho antes. Se contiene. Recuerda que él ya había avisado dos veces por correo.",
  question: "¿Qué preguntarías para descubrir qué ha fallado sin convertir la reunión en un juicio?",
  answer: "«Raúl, ¿en qué momento necesitabas una respuesta y qué hicimos con tu aviso?». Si el mensaje llegó a tiempo, pedirle que avise antes gastará otro lunes. Quizá bastaba con decidir quién debía confirmar la entrega.",
  task: "En tu próxima reunión apunta un aviso, una persona que responderá y una hora. Al terminar comprueba si ambos habéis anotado lo mismo.",
  lesson: "Si la persona ya había hablado, cambia la forma de recoger la respuesta antes de pedirle que vuelva a hablar."
};

export function parseReading(text) {
  const parts=text.replace(/\r\n?/g,"\n").trim().split(/^LECTORLAB · PRUEBA DE CAMPO (0[1-9]|1[0-2])$/m);
  const fields=parts[2]?.trim().split(/\n\s*\n/).map(x=>x.trim());
  if(parts.length!==3 || fields.length!==6 || fields.some(x=>!x || x.length>1500)){
    throw Error("Elige un TXT de Para-la-app de la edición de laboratorio.");
  }
  const [title,scene,question,answer,task,lesson]=fields;
  return {number:parts[1],title,scene,question,answer,task,lesson};
}
