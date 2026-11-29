// =========================================================================
// 1. CONJUNTOS DE DATOS DEL SECTOR ENERGÉTICO (SUBESTACIÓN ELÉCTRICA)
// Cada zona tiene un GIF animado de falla (antes) y un GIF normal (después).
// Si haces tus propios GIFs, solo reemplaza los archivos en la carpeta img/.
// =========================================================================

const ZONAS_SUBESTACION = [
  { id: "barra",         nombre: "Barra 115 kV",            gifFalla: "img/barra_falla.gif",   gifOk: "img/barra_ok.gif" },
  { id: "transformador", nombre: "Transformadores T1–T3",   gifFalla: "img/temp_falla.gif",    gifOk: "img/temp_ok.gif" },
  { id: "linea",         nombre: "Líneas y Alimentadores",  gifFalla: "img/linea_falla.gif",   gifOk: "img/linea_ok.gif" },
  { id: "frecuencia",    nombre: "Bus Principal / Frec.",   gifFalla: "img/hz_falla.gif",      gifOk: "img/hz_ok.gif" },
  { id: "medidor",       nombre: "Medidores y Capacitores", gifFalla: "img/medidor_falla.gif", gifOk: "img/medidor_ok.gif" }
];

const EVENTOS_BASE = [
  { id: "EV-01", evento: "Variación leve de factor de potencia", equipo: "Banco Cap. C2",    medicion: "FP = 0.91",       severidad: 28, icono: "img/medidor.png",       zona: "medidor" },
  { id: "EV-02", evento: "Cortocircuito trifásico en barra",     equipo: "Barra 115 kV",     medicion: "Icc = 18.4 kA",   severidad: 98, icono: "img/cortocircuito.png", zona: "barra" },
  { id: "EV-03", evento: "Distorsión armónica moderada",         equipo: "Alimentador A4",   medicion: "THD = 6.2%",      severidad: 45, icono: "img/frecuencia.png",    zona: "frecuencia" },
  { id: "EV-04", evento: "Sobretemperatura crítica en aceite",   equipo: "Transformador T1", medicion: "T = 104 °C",      severidad: 92, icono: "img/transformador.png", zona: "transformador" },
  { id: "EV-05", evento: "Sobrecarga en línea de distribución",  equipo: "Línea L3 (23 kV)", medicion: "118% carga nom.", severidad: 76, icono: "img/linea.png",         zona: "linea" },
  { id: "EV-06", evento: "Subfrecuencia del sistema",            equipo: "Bus Principal",    medicion: "f = 59.1 Hz",     severidad: 89, icono: "img/frecuencia.png",    zona: "frecuencia" },
  { id: "EV-07", evento: "Desbalance de tensión entre fases",    equipo: "Circuito C1",      medicion: "3.8% desbalance", severidad: 54, icono: "img/linea.png",         zona: "linea" },
  { id: "EV-08", evento: "Pérdida de comunicación en medidor",   equipo: "Medidor M07",      medicion: "Sin señal 3 min", severidad: 15, icono: "img/medidor.png",       zona: "medidor" },
  { id: "EV-09", evento: "Disparo de relevador diferencial",     equipo: "Transformador T2", medicion: "Protec. 87T",     severidad: 95, icono: "img/transformador.png", zona: "transformador" },
  { id: "EV-10", evento: "Caída momentánea de voltaje (Sag)",    equipo: "Alimentador A2",   medicion: "0.84 p.u.",       severidad: 63, icono: "img/linea.png",         zona: "linea" },
  { id: "EV-11", evento: "Falla monofásica a tierra",            equipo: "Línea L1 (115 kV)",medicion: "Icc = 9.2 kA",    severidad: 84, icono: "img/cortocircuito.png", zona: "barra" },
  { id: "EV-12", evento: "Nivel bajo de aceite aislante",        equipo: "Transformador T3", medicion: "Nivel 68%",       severidad: 71, icono: "img/transformador.png", zona: "transformador" },
  { id: "EV-13", evento: "Sobretensión transitoria por maniobra",equipo: "Bus Secundario",   medicion: "1.14 p.u.",       severidad: 80, icono: "img/cortocircuito.png", zona: "barra" },
  { id: "EV-14", evento: "Desviación leve de frecuencia",        equipo: "Generador Aux.",   medicion: "f = 60.3 Hz",     severidad: 36, icono: "img/frecuencia.png",    zona: "frecuencia" },
  { id: "EV-15", evento: "Mantenimiento preventivo programado",  equipo: "Seccionador S4",   medicion: "Aviso rutina",    severidad: 21, icono: "img/medidor.png",       zona: "medidor" }
];

// =========================================================================
// 2. VARIABLES DE ESTADO Y REFERENCIAS AL HTML
// =========================================================================

let arreglo = [];           // Arreglo de trabajo que ordena Heap Sort
let despachados = [];       // Cola de salida (del evento más crítico al menor)
let comparaciones = 0;
let swaps = 0;

let ejecutando = false;
let pausado = false;
let ejecucionId = 0;        // Controla cancelaciones limpias al reiniciar
let velocidadMs = 600;

// Controles
const selectEscenario = document.getElementById("selectEscenario");
const btnCargar       = document.getElementById("btnCargar");
const btnEjecutar     = document.getElementById("btnEjecutar");
const btnPausar       = document.getElementById("btnPausar");
const btnReiniciar    = document.getElementById("btnReiniciar");
const rangoVelocidad  = document.getElementById("rangoVelocidad");
const textoVelocidad  = document.getElementById("textoVelocidad");

// Paneles de salida
const metComparaciones  = document.getElementById("metComparaciones");
const metSwaps          = document.getElementById("metSwaps");
const metTiempo         = document.getElementById("metTiempo");
const metEventos        = document.getElementById("metEventos");
const mensajePaso       = document.getElementById("mensajePaso");
const vistaSubestacion  = document.getElementById("vistaSubestacion");
const vistaArbol        = document.getElementById("vistaArbol");
const vistaArreglo      = document.getElementById("vistaArreglo");
const tablaDespachoBody = document.getElementById("tablaDespachoBody");

// =========================================================================
// 3. FUNCIONES AUXILIARES (CARGA, PAUSA Y DIBUJO EN PANTALLA)
// =========================================================================

// Crea las 5 tarjetas de la subestación una sola vez para que los GIFs
// nunca se reinicien ni parpadeen mientras corre Heap Sort.
function inicializarSubestacion() {
  if (!vistaSubestacion) return;
  vistaSubestacion.innerHTML = "";

  ZONAS_SUBESTACION.forEach(zona => {
    const tarjeta = document.createElement("div");
    tarjeta.id = "zona-" + zona.id;
    tarjeta.className = "zona-equipo estado-ok";
    tarjeta.innerHTML = `
      <div class="zona-equipo-top">
        <span class="zona-badge"><i class="led led-ok"></i>NORMAL</span>
      </div>
      <img class="zona-gif" src="${zona.gifOk}" data-actual="${zona.gifOk}" alt="${zona.nombre}">
      <div class="zona-nombre">${zona.nombre}</div>
      <div class="zona-lectura">Operación estable</div>
      <div class="zona-contador">Sin alarmas activas</div>
    `;
    vistaSubestacion.appendChild(tarjeta);
  });
}

function obtenerDatosEscenario() {
  const tipo = selectEscenario.value;
  let cantidad = 10;
  if (tipo === "normal") cantidad = 8;
  if (tipo === "estres") cantidad = 15;

  return EVENTOS_BASE.slice(0, cantidad).map(item => ({ ...item }));
}

function cargarDatos() {
  ejecucionId++;
  ejecutando = false;
  pausado = false;

  arreglo = obtenerDatosEscenario();
  despachados = [];
  comparaciones = 0;
  swaps = 0;

  actualizarMetricas("0.00000 ms");
  mensajePaso.textContent = "Datos cargados (" + arreglo.length + " alarmas). Presiona 'Ejecutar Ordenamiento'.";

  btnEjecutar.disabled = false;
  btnPausar.disabled = true;
  btnPausar.textContent = "Pausar";

  dibujarVista({}, arreglo.length);
  dibujarTablaDespacho();
}

function actualizarMetricas(tiempoTexto) {
  metComparaciones.textContent = comparaciones;
  metSwaps.textContent = swaps;
  metEventos.textContent = arreglo.length;
  if (tiempoTexto !== undefined) {
    metTiempo.textContent = tiempoTexto;
  }
}

async function esperar(idActual) {
  while (pausado) {
    if (idActual !== ejecucionId) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await new Promise(resolve => setTimeout(resolve, velocidadMs));
}

// Actualiza las tarjetas de la subestación y cambia el GIF solo cuando pasa
// de estado de falla (antes) a estado normal/atendido (después).
function dibujarSubestacion(estados = {}, limiteHeap = arreglo.length) {
  if (!vistaSubestacion) return;

  const zonasActivas = new Set();
  Object.keys(estados).forEach(idxStr => {
    const idx = Number(idxStr);
    if (arreglo[idx]) zonasActivas.add(arreglo[idx].zona);
  });

  ZONAS_SUBESTACION.forEach(zona => {
    const tarjeta = document.getElementById("zona-" + zona.id);
    if (!tarjeta) return;

    const pendientes = [];
    for (let i = 0; i < limiteHeap; i++) {
      if (arreglo[i].zona === zona.id) {
        pendientes.push(arreglo[i]);
      }
    }

    let claseEstado = "estado-ok";
    let claseLed = "led-ok";
    let textoEstado = "ATENDIDO";
    let textoLectura = "Operación normal";
    let textoContador = "Sin alarmas activas";
    let rutaGif = zona.gifOk;

    if (pendientes.length > 0) {
      rutaGif = zona.gifFalla;

      let masGrave = pendientes[0];
      pendientes.forEach(ev => {
        if (ev.severidad > masGrave.severidad) masGrave = ev;
      });

      if (masGrave.severidad >= 80) {
        claseEstado = "estado-critico";
        claseLed = "led-critico";
        textoEstado = "CRÍTICO (" + masGrave.severidad + ")";
      } else if (masGrave.severidad >= 50) {
        claseEstado = "estado-alerta";
        claseLed = "led-alerta";
        textoEstado = "ALERTA (" + masGrave.severidad + ")";
      } else {
        claseEstado = "estado-leve";
        claseLed = "led-leve";
        textoEstado = "LEVE (" + masGrave.severidad + ")";
      }

      textoLectura = masGrave.id + ": " + masGrave.medicion;
      textoContador = pendientes.length === 1
        ? "1 alarma pendiente"
        : pendientes.length + " alarmas pendientes";
    }

    tarjeta.className = "zona-equipo " + claseEstado + (zonasActivas.has(zona.id) ? " zona-activa" : "");
    tarjeta.querySelector(".zona-badge").innerHTML = `<i class="led ${claseLed}"></i>${textoEstado}`;
    tarjeta.querySelector(".zona-lectura").textContent = textoLectura;
    tarjeta.querySelector(".zona-contador").textContent = textoContador;

    // Solo cambia la imagen si realmente cambió entre falla y normal
    const imgGif = tarjeta.querySelector(".zona-gif");
    if (imgGif.dataset.actual !== rutaGif) {
      imgGif.src = rutaGif;
      imgGif.dataset.actual = rutaGif;
    }
  });
}

function dibujarVista(estados = {}, limiteHeap = arreglo.length) {
  // --- A) Mapa Unifilar de Subestación con GIFs ---
  dibujarSubestacion(estados, limiteHeap);

  // --- B) Árbol Binario por niveles (1, 2, 4, 8 nodos) ---
  vistaArbol.innerHTML = "";
  let inicioNivel = 0;
  let nodosEnNivel = 1;

  while (inicioNivel < arreglo.length) {
    const fila = document.createElement("div");
    fila.className = "nivel-arbol";

    const finNivel = Math.min(inicioNivel + nodosEnNivel, arreglo.length);
    for (let i = inicioNivel; i < finNivel; i++) {
      const item = arreglo[i];
      const nodo = document.createElement("div");

      let claseEstado = "normal";
      if (i >= limiteHeap) claseEstado = "ordenado";
      if (estados[i]) claseEstado = estados[i];

      nodo.className = "nodo-arbol " + claseEstado;
      nodo.innerHTML = `
        <img src="${item.icono}" alt="${item.equipo}">
        <div class="nodo-valor">${item.severidad}</div>
        <div class="nodo-id">${item.id} [idx ${i}]</div>
      `;
      fila.appendChild(nodo);
    }

    vistaArbol.appendChild(fila);
    inicioNivel = finNivel;
    nodosEnNivel *= 2;
  }

  // --- C) Arreglo en memoria (barras proporcionales a la severidad) ---
  vistaArreglo.innerHTML = "";
  for (let i = 0; i < arreglo.length; i++) {
    const item = arreglo[i];
    const contenedorBarra = document.createElement("div");
    contenedorBarra.className = "barra-item";

    let claseEstado = "normal";
    if (i >= limiteHeap) claseEstado = "ordenado";
    if (estados[i]) claseEstado = estados[i];

    const alturaPx = Math.max(28, Math.round(item.severidad * 1.45));

    const etiquetaEquipo = item.equipo.split(" ")[0]
      .replace("Transformador", "TRAFO")
      .replace("Alimentador", "ALIM.")
      .replace("Circuito", "CIRC.")
      .replace("Medidor", "MED.")
      .replace("Generador", "GEN.")
      .replace("Seccionador", "SECC.");

    contenedorBarra.innerHTML = `
      <img src="${item.icono}" alt="${item.equipo}" class="barra-icono">
      <div class="barra-grafica ${claseEstado}" style="height: ${alturaPx}px;">
        ${item.severidad}
      </div>
      <div class="barra-etiqueta" title="${item.equipo}">
        <strong>${item.id}</strong><br>${etiquetaEquipo}
      </div>
    `;
    vistaArreglo.appendChild(contenedorBarra);
  }
}

function dibujarTablaDespacho() {
  if (despachados.length === 0) {
    tablaDespachoBody.innerHTML = `
      <tr>
        <td colspan="7" class="texto-vacio">Ejecuta el algoritmo para ver el despacho en orden de prioridad.</td>
      </tr>
    `;
    return;
  }

  tablaDespachoBody.innerHTML = "";
  despachados.forEach((item, index) => {
    let claseBadge = "sev-baja";
    if (item.severidad >= 80) claseBadge = "sev-alta";
    else if (item.severidad >= 50) claseBadge = "sev-media";

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td><strong>#${index + 1}</strong></td>
      <td><img src="${item.icono}" alt="${item.equipo}" class="icono-tabla"></td>
      <td>${item.id}</td>
      <td>${item.evento}</td>
      <td>${item.equipo}</td>
      <td>${item.medicion}</td>
      <td><span class="badge-severidad ${claseBadge}">${item.severidad} / 100</span></td>
    `;
    tablaDespachoBody.appendChild(fila);
  });
}

// =========================================================================
// 4. MEDICIÓN DE TIEMPO REAL DEL ALGORITMO (PROMEDIO DE 50,000 CORRIDAS)
// =========================================================================

function medirTiempoRealHeapSort(datosOriginales) {
  const n = datosOriginales.length;
  const copia = new Array(n);
  const REPETICIONES = 50000;

  function heapifyPuro(arr, tam, i) {
    let mayor = i;
    const izq = 2 * i + 1;
    const der = 2 * i + 2;

    if (izq < tam && arr[izq].severidad > arr[mayor].severidad) mayor = izq;
    if (der < tam && arr[der].severidad > arr[mayor].severidad) mayor = der;

    if (mayor !== i) {
      const temp = arr[i];
      arr[i] = arr[mayor];
      arr[mayor] = temp;
      heapifyPuro(arr, tam, mayor);
    }
  }

  const inicio = performance.now();

  for (let r = 0; r < REPETICIONES; r++) {
    for (let k = 0; k < n; k++) copia[k] = datosOriginales[k];

    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      heapifyPuro(copia, n, i);
    }
    for (let i = n - 1; i > 0; i--) {
      const temp = copia[0];
      copia[0] = copia[i];
      copia[i] = temp;
      heapifyPuro(copia, i, 0);
    }
  }

  const fin = performance.now();
  const promedioMs = (fin - inicio) / REPETICIONES;
  return promedioMs.toFixed(5) + " ms";
}

// =========================================================================
// 5. ALGORITMO HEAP SORT ANIMADO (ADAPTADO DIRECTAMENTE DESDE C)
// =========================================================================

async function heapify(n, i, idActual) {
  if (idActual !== ejecucionId) return;

  let mayor = i;
  const izq = 2 * i + 1;
  const der = 2 * i + 2;

  if (izq < n) {
    comparaciones++;
    actualizarMetricas();
    mensajePaso.textContent = `Comparando padre ${arreglo[mayor].id} (${arreglo[mayor].severidad}) con hijo izquierdo ${arreglo[izq].id} (${arreglo[izq].severidad}).`;
    dibujarVista({ [mayor]: "comparando", [izq]: "comparando" }, n);
    await esperar(idActual);
    if (idActual !== ejecucionId) return;

    if (arreglo[izq].severidad > arreglo[mayor].severidad) {
      mayor = izq;
    }
  }

  if (der < n) {
    comparaciones++;
    actualizarMetricas();
    mensajePaso.textContent = `Comparando actual mayor ${arreglo[mayor].id} (${arreglo[mayor].severidad}) con hijo derecho ${arreglo[der].id} (${arreglo[der].severidad}).`;
    dibujarVista({ [mayor]: "comparando", [der]: "comparando" }, n);
    await esperar(idActual);
    if (idActual !== ejecucionId) return;

    if (arreglo[der].severidad > arreglo[mayor].severidad) {
      mayor = der;
    }
  }

  if (mayor !== i) {
    swaps++;
    actualizarMetricas();
    mensajePaso.textContent = `Intercambio (Swap): sube ${arreglo[mayor].id} (${arreglo[mayor].severidad}) y baja ${arreglo[i].id} (${arreglo[i].severidad}).`;

    const temp = arreglo[i];
    arreglo[i] = arreglo[mayor];
    arreglo[mayor] = temp;

    dibujarVista({ [i]: "intercambio", [mayor]: "intercambio" }, n);
    await esperar(idActual);
    if (idActual !== ejecucionId) return;

    await heapify(n, mayor, idActual);
  }
}

async function ejecutarHeapSort() {
  if (ejecutando) return;

  const idActual = ++ejecucionId;
  ejecutando = true;
  pausado = false;
  comparaciones = 0;
  swaps = 0;
  despachados = [];

  btnEjecutar.disabled = true;
  btnPausar.disabled = false;
  btnPausar.textContent = "Pausar";
  dibujarTablaDespacho();

  const tiempoReal = medirTiempoRealHeapSort(arreglo);
  actualizarMetricas(tiempoReal);

  const n = arreglo.length;

  // FASE 1: Construir el Max-Heap inicial
  mensajePaso.textContent = "Fase 1: Construyendo el Max-Heap inicial...";
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    await heapify(n, i, idActual);
    if (idActual !== ejecucionId) return;
  }

  // FASE 2: Extraer el elemento de mayor severidad (raíz) uno por uno
  for (let i = n - 1; i > 0; i--) {
    swaps++;
    actualizarMetricas();
    mensajePaso.textContent = `Fase 2: Despachando alarma más crítica ${arreglo[0].id} (severidad ${arreglo[0].severidad}) desde la raíz.`;

    const temp = arreglo[0];
    arreglo[0] = arreglo[i];
    arreglo[i] = temp;

    despachados.push(arreglo[i]);
    dibujarTablaDespacho();

    dibujarVista({ [0]: "intercambio", [i]: "intercambio" }, i);
    await esperar(idActual);
    if (idActual !== ejecucionId) return;

    await heapify(i, 0, idActual);
    if (idActual !== ejecucionId) return;
  }

  despachados.push(arreglo[0]);
  dibujarTablaDespacho();

  dibujarVista({}, 0);
  mensajePaso.textContent = `Ordenamiento completado. ${comparaciones} comparaciones, ${swaps} intercambios (${tiempoReal}).`;

  ejecutando = false;
  btnPausar.disabled = true;
}

// =========================================================================
// 6. EVENTOS DE BOTONES E INICIO
// =========================================================================

selectEscenario.addEventListener("change", cargarDatos);
btnCargar.addEventListener("click", cargarDatos);
btnReiniciar.addEventListener("click", cargarDatos);
btnEjecutar.addEventListener("click", ejecutarHeapSort);

btnPausar.addEventListener("click", () => {
  if (!ejecutando) return;
  pausado = !pausado;
  btnPausar.textContent = pausado ? "Reanudar" : "Pausar";
  if (pausado) {
    mensajePaso.textContent = "Simulación pausada.";
  }
});

rangoVelocidad.addEventListener("input", () => {
  velocidadMs = Number(rangoVelocidad.value);
  textoVelocidad.textContent = velocidadMs + " ms";
});

// Inicializar tarjetas SCADA y cargar escenario inicial
inicializarSubestacion();
cargarDatos();
