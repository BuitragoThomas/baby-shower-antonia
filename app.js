const API_URL =
  "https://script.google.com/macros/s/AKfycbx5meM3DUGyP7J-v17XBwQ2n_c4qlOJ9VOggMo5JmmMPGiZt93e1k9Co9p6e5uXy_elgQ/exec";

let categorias = [
  { id: 1, categoria: "Ropita 0–3 meses", detalle: "Talla 0–1 (~56–62 cm / 3,6–5,7 kg)" },
  { id: 2, categoria: "Ropita 3–6 meses", detalle: "Talla 1 (~61–68 cm / 5,7–7,5 kg)" },
  { id: 3, categoria: "Ropita 6–9 meses", detalle: "Talla 2 (~67–74 cm / 7,5–9 kg)" },
  { id: 4, categoria: "Ropita 9–12 meses", detalle: "Talla 3 (~72–80 cm / 9–10,5 kg)" },
  { id: 5, categoria: "Ropita 12–18 meses", detalle: "Talla 12–18 meses" },
  { id: 6, categoria: "Productos de aseo", detalle: "Shampoo, jabón, crema hidratante o antipañalitis" },
  { id: 7, categoria: "Juguetes didácticos", detalle: "Musicales o libros de tela (sin mordedores)" }
];

const WHEEL_COLORS = [
  "#B2707B",
  "#FADADD",
  "#D998A2",
  "#FCE68A",
  "#C6848E",
  "#F4C2C7",
  "#E5B299"
];

let modoRegaloSeleccionado = null;
let ruletaGirando = false;
let rotacionActual = 0;

const formSection = document.getElementById("form-section");
const resultadoCard = document.getElementById("resultado-card");
const inputNombre = document.getElementById("nombre");
const radiosAsiste = document.querySelectorAll('input[name="asiste"]');
const radiosModalidad = document.querySelectorAll('input[name="modalidad"]');
const bloqueNoAsiste = document.getElementById("bloque-no-asiste");
const bloqueSiAsiste = document.getElementById("bloque-si-asiste");
const bloqueNumFamilia = document.getElementById("bloque-num-familia");
const inputNumAcompanantes = document.getElementById("num-acompanantes");
const contenedorAcompanantes = document.getElementById("contenedor-acompanantes");

const btnModoRuleta = document.getElementById("btn-modo-ruleta");
const btnModoYaCompre = document.getElementById("btn-modo-ya-compre");
const panelRuleta = document.getElementById("panel-ruleta");
const panelYaCompre = document.getElementById("panel-ya-compre");

const btnEnviarNo = document.getElementById("btn-enviar-no");
const btnGirar = document.getElementById("btn-girar");
const btnEnviarComprado = document.getElementById("btn-enviar-comprado");
const inputRegaloComprado = document.getElementById("regalo-comprado");
const inputDetalleComprado = document.getElementById("detalle-comprado");

const formError = document.getElementById("form-error");
const wheelCanvas = document.getElementById("wheel-canvas");
const listaCubiertos = document.getElementById("lista-cubiertos");
const btnRefrescar = document.getElementById("btn-refrescar");

document.addEventListener("DOMContentLoaded", () => {
  dibujarRuleta();
  cargarDatosEnVivo();
  setInterval(cargarDatosEnVivo, 30000);
});

// ---------------- EVENTOS DEL FORMULARIO ----------------

radiosAsiste.forEach((radio) => {
  radio.addEventListener("change", () => {
    ocultarError();
    if (radio.value === "Sí") {
      bloqueSiAsiste.classList.remove("hidden");
      bloqueNoAsiste.classList.add("hidden");
    } else {
      bloqueNoAsiste.classList.remove("hidden");
      bloqueSiAsiste.classList.add("hidden");
    }
  });
});

radiosModalidad.forEach((radio) => {
  radio.addEventListener("change", () => {
    ocultarError();
    if (radio.value === "Solo") {
      bloqueNumFamilia.classList.add("hidden");
      inputNumAcompanantes.value = "";
      renderizarCamposAcompanantes(0);
    } else if (radio.value === "En pareja") {
      bloqueNumFamilia.classList.add("hidden");
      inputNumAcompanantes.value = "1";
      renderizarCamposAcompanantes(1, "Nombre completo de tu pareja");
    } else if (radio.value === "En familia") {
      bloqueNumFamilia.classList.remove("hidden");
      const cantidad = parseInt(inputNumAcompanantes.value, 10) || 0;
      renderizarCamposAcompanantes(cantidad);
    }
  });
});

inputNumAcompanantes.addEventListener("input", () => {
  let cantidad = parseInt(inputNumAcompanantes.value, 10);
  if (isNaN(cantidad) || cantidad < 1) {
    renderizarCamposAcompanantes(0);
    return;
  }
  if (cantidad > 15) {
    cantidad = 15;
    inputNumAcompanantes.value = "15";
  }
  renderizarCamposAcompanantes(cantidad);
});

btnModoRuleta.addEventListener("click", () => {
  ocultarError();
  modoRegaloSeleccionado = "ruleta";
  btnModoRuleta.classList.add("active");
  btnModoYaCompre.classList.remove("active");
  panelRuleta.classList.remove("hidden");
  panelYaCompre.classList.add("hidden");
  dibujarRuleta();
});

btnModoYaCompre.addEventListener("click", () => {
  ocultarError();
  modoRegaloSeleccionado = "ya_compre";
  btnModoYaCompre.classList.add("active");
  btnModoRuleta.classList.remove("active");
  panelYaCompre.classList.remove("hidden");
  panelRuleta.classList.add("hidden");
});

btnRefrescar.addEventListener("click", () => {
  btnRefrescar.textContent = "↻ ...";
  cargarDatosEnVivo().finally(() => {
    btnRefrescar.textContent = "↻ Actualizar";
  });
});

// ---------------- ENVÍOS AL BACKEND ----------------

btnEnviarNo.addEventListener("click", async () => {
  ocultarError();
  const nombre = inputNombre.value.trim();
  if (!nombre) {
    mostrarError("Por favor escribe tu nombre completo.");
    return;
  }

  btnEnviarNo.disabled = true;
  btnEnviarNo.textContent = "Guardando...";

  try {
    const res = await enviarDatos({
      nombre,
      asiste: "No"
    });

    if (!res.ok) throw new Error(res.error || "No se pudo guardar.");

    mostrarResultadoFinal({
      icono: "💌",
      titulo: "¡Gracias por avisarnos!",
      mensaje: `Registramos tu respuesta, ${nombre}. ¡Te enviamos un abrazo gigante de parte de Antonia!`,
      mostrarCover: false
    });
  } catch (err) {
    mostrarError(err.message);
    btnEnviarNo.disabled = false;
    btnEnviarNo.textContent = "Enviar confirmación";
  }
});

btnGirar.addEventListener("click", async () => {
  if (ruletaGirando) return;
  ocultarError();

  const datosBase = validarDatosAsistente();
  if (!datosBase) return;

  ruletaGirando = true;
  btnGirar.disabled = true;
  btnGirar.textContent = "Consultando ruleta...";

  try {
    const res = await enviarDatos({
      ...datosBase,
      asiste: "Sí",
      tipoRegalo: "ruleta"
    });

    if (!res.ok) throw new Error(res.error || "No se pudo girar la ruleta.");

    btnGirar.textContent = "¡Girando...!";
    const ganador = res.ganador;

    await animarRuletaHasta(ganador.indice);

    mostrarResultadoFinal({
      icono: "🎉",
      titulo: "¡Nos vemos en el Baby Shower!",
      mensaje: `Gracias por confirmar, ${datosBase.nombre}. ¡Qué emoción celebrar juntos la llegada de Antonia!`,
      etiquetaRegalo: "Te tocó en la ruleta",
      regaloNombre: ganador.categoria,
      regaloDetalle: ganador.detalle,
      mostrarCover: true
    });
  } catch (err) {
    mostrarError(err.message);
    ruletaGirando = false;
    btnGirar.disabled = false;
    btnGirar.textContent = "Girar ruleta y confirmar asistencia";
  }
});

btnEnviarComprado.addEventListener("click", async () => {
  ocultarError();

  const datosBase = validarDatosAsistente();
  if (!datosBase) return;

  const regaloComprado = inputRegaloComprado.value.trim();
  const detalleComprado = inputDetalleComprado.value.trim();

  if (!regaloComprado) {
    mostrarError("Por favor escribe qué regalo compraste.");
    inputRegaloComprado.focus();
    return;
  }

  btnEnviarComprado.disabled = true;
  btnEnviarComprado.textContent = "Guardando confirmación...";

  try {
    const res = await enviarDatos({
      ...datosBase,
      asiste: "Sí",
      tipoRegalo: "ya_compre",
      regaloComprado,
      detalleComprado
    });

    if (!res.ok) throw new Error(res.error || "No se pudo guardar tu regalo.");

    await cargarDatosEnVivo();

    mostrarResultadoFinal({
      icono: "🎁",
      titulo: "¡Confirmación guardada!",
      mensaje: `Gracias, ${datosBase.nombre}. Tu regalo ya quedó en la lista anónima para que nadie lo repita.`,
      etiquetaRegalo: "Regalo registrado",
      regaloNombre: res.regalo,
      regaloDetalle: res.detalle || "Sin detalle adicional",
      mostrarCover: true
    });
  } catch (err) {
    mostrarError(err.message);
    btnEnviarComprado.disabled = false;
    btnEnviarComprado.textContent = "Confirmar asistencia y registrar regalo";
  }
});

// ---------------- FUNCIONES AUXILIARES ----------------

function renderizarCamposAcompanantes(cantidad, etiquetaPersonalizada = null) {
  contenedorAcompanantes.innerHTML = "";
  if (cantidad <= 0) {
    contenedorAcompanantes.classList.add("hidden");
    return;
  }

  contenedorAcompanantes.classList.remove("hidden");
  for (let i = 1; i <= cantidad; i++) {
    const div = document.createElement("div");
    div.className = "field";

    const label = document.createElement("label");
    label.setAttribute("for", `acomp-${i}`);
    label.innerHTML = `${etiquetaPersonalizada || `Nombre completo del acompañante ${i}`} <span class="req">*</span>`;

    const input = document.createElement("input");
    input.type = "text";
    input.id = `acomp-${i}`;
    input.className = "input-acompanante";
    input.placeholder = "Nombre y apellido";
    input.required = true;

    div.appendChild(label);
    div.appendChild(input);
    contenedorAcompanantes.appendChild(div);
  }
}

function validarDatosAsistente() {
  const nombre = inputNombre.value.trim();
  if (!nombre) {
    mostrarError("Por favor escribe tu nombre completo.");
    inputNombre.focus();
    return null;
  }

  const radioMod = document.querySelector('input[name="modalidad"]:checked');
  if (!radioMod) {
    mostrarError("Indica si vienes solo/a, en pareja o en familia.");
    return null;
  }

  const modalidad = radioMod.value;
  let numAcompanantes = 0;
  const acompanantes = [];

  if (modalidad === "En pareja") {
    numAcompanantes = 1;
  } else if (modalidad === "En familia") {
    numAcompanantes = parseInt(inputNumAcompanantes.value, 10);
    if (isNaN(numAcompanantes) || numAcompanantes < 1) {
      mostrarError("Indica cuántas personas vienen contigo (sin incluirte).");
      inputNumAcompanantes.focus();
      return null;
    }
  }

  if (numAcompanantes > 0) {
    const inputsAcomp = document.querySelectorAll(".input-acompanante");
    for (let i = 0; i < inputsAcomp.length; i++) {
      const val = inputsAcomp[i].value.trim();
      if (!val) {
        mostrarError(`Por favor escribe el nombre completo del acompañante ${i + 1}.`);
        inputsAcomp[i].focus();
        return null;
      }
      acompanantes.push(val);
    }
  }

  return { nombre, modalidad, numAcompanantes, acompanantes };
}

async function enviarDatos(payload) {
  // Usamos text/plain para evitar bloqueos CORS preflight de Google Apps Script
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Hubo un problema de conexión. Intenta de nuevo.");
  }
  return await response.json();
}

async function cargarDatosEnVivo() {
  try {
    const response = await fetch(API_URL);
    const data = await response.json();
    if (!data.ok) return;

    if (Array.isArray(data.categorias) && data.categorias.length > 0) {
      categorias = data.categorias;
      dibujarRuleta();
    }

    renderizarListaCubiertos(data.regalosCubiertos || []);
  } catch (err) {
    console.error("Error cargando datos en vivo:", err);
  }
}

function renderizarListaCubiertos(lista) {
  listaCubiertos.innerHTML = "";
  if (!lista.length) {
    listaCubiertos.innerHTML =
      '<li class="empty-state">Aún no hay regalos registrados en esta lista.</li>';
    return;
  }

  lista.forEach((item) => {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = item.regalo;
    li.appendChild(strong);

    if (item.detalle) {
      const span = document.createElement("span");
      span.textContent = item.detalle;
      li.appendChild(span);
    }
    listaCubiertos.appendChild(li);
  });
}

// ---------------- DIBUJO Y ANIMACIÓN DE LA RULETA ----------------

function dibujarRuleta() {
  const ctx = wheelCanvas.getContext("2d");
  const size = wheelCanvas.width;
  const center = size / 2;
  const radius = center - 4;
  const total = categorias.length;
  const arc = (2 * Math.PI) / total;

  ctx.clearRect(0, 0, size, size);

  categorias.forEach((cat, i) => {
    const startAngle = i * arc;
    const endAngle = startAngle + arc;
    const bgColor = WHEEL_COLORS[i % WHEEL_COLORS.length];

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(startAngle + arc / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = bgColor === "#B2707B" || bgColor === "#C6848E" ? "#FFFFFF" : "#5D3F44";
    ctx.font = "700 12px Quicksand, sans-serif";

    const texto = acortarTexto(cat.categoria, 18);
    ctx.fillText(texto, radius - 14, 4);
    ctx.restore();
  });
}

function acortarTexto(str, max) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

function animarRuletaHasta(indiceGanador) {
  return new Promise((resolve) => {
    const total = categorias.length;
    const degPerSlice = 360 / total;

    const centroGajo = (indiceGanador + 0.5) * degPerSlice;
    const variacion = (Math.random() - 0.5) * (degPerSlice * 0.45);
    const anguloObjetivo = ((270 - centroGajo + variacion) % 360 + 360) % 360;

    const vueltasExtra = 6 * 360;
    rotacionActual = vueltasExtra + anguloObjetivo;

    wheelCanvas.style.transform = `rotate(${rotacionActual}deg)`;

    setTimeout(() => {
      resolve();
    }, 5200);
  });
}

function mostrarResultadoFinal({
  icono,
  titulo,
  mensaje,
  etiquetaRegalo,
  regaloNombre,
  regaloDetalle,
  mostrarCover
}) {
  formSection.classList.add("hidden");
  resultadoCard.classList.remove("hidden");

  document.getElementById("res-icon").textContent = icono;
  document.getElementById("res-titulo").textContent = titulo;
  document.getElementById("res-mensaje").textContent = mensaje;

  const boxRegalo = document.getElementById("res-regalo-box");
  if (regaloNombre) {
    boxRegalo.classList.remove("hidden");
    document.getElementById("res-regalo-etiqueta").textContent = etiquetaRegalo;
    document.getElementById("res-regalo-nombre").textContent = regaloNombre;
    document.getElementById("res-regalo-detalle").textContent = regaloDetalle || "";
  } else {
    boxRegalo.classList.add("hidden");
  }

  const coverBox = document.getElementById("res-cover-recordatorio");
  coverBox.classList.toggle("hidden", !mostrarCover);

  resultadoCard.scrollIntoView({ behavior: "smooth", block: "center" });
}

function mostrarError(msg) {
  formError.textContent = msg;
  formError.classList.remove("hidden");
}

function ocultarError() {
  formError.classList.add("hidden");
  formError.textContent = "";
}