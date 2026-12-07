'use strict';

const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const initial = () => ({
  saved: [], applications: { analista: 'En revisión' }, ai: {},
  skills: 'Organización, Excel', preference: 'Automático', profile: '', dismissed: false,
});
const storageKey = 'conecta-empleo-v1';
let state = initial();
try {
  state = { ...state, ...JSON.parse(localStorage.getItem(storageKey)) };
} catch {
  // The prototype remains usable when browser storage is unavailable.
}

const jobs = {
  practica: { title: 'Practicante de sistemas', requirements: 'Ser estudiante de Sistemas o de una carrera afín y manejar hojas de cálculo básicas.', deadline: '20 de diciembre', mode: 'Híbrida' },
  analista: { title: 'Analista senior', requirements: 'Tres años de experiencia en análisis y manejo de reportes.', salary: 3500, mode: 'Híbrida', location: 'Lima' },
  lider: { title: 'Líder de proyectos', requirements: 'Experiencia liderando proyectos y coordinando equipos.', salary: 4800, mode: 'Remota', location: 'Todo el Perú' },
  logistica: { title: 'Asistente de logística', requirements: 'Excel básico y organización de inventarios.', deadline: '22 de diciembre' },
  operaciones: { title: 'Asistente de operaciones', requirements: 'Organización de tareas y seguimiento de indicadores.', deadline: '23 de diciembre' },
};
const routes = {
  'primer-empleo': ['Mi primera oportunidad', 'Encuentra prácticas y empleos que se ajustan a tu formación.'],
  experiencia: ['Compara oportunidades', 'Revisa sueldo, modalidad y beneficios antes de dar el siguiente paso.'],
  transicion: ['Explora un nuevo sector', 'Descubre dónde puedes aplicar tus habilidades y qué aprender para avanzar.'],
};
let current = 'primer-empleo';

function notify(message) {
  find('#feedback').textContent = message;
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    notify('Los cambios se mantendrán mientras esta página esté abierta.');
  }
  render();
}

function navigate() {
  const destination = location.hash.slice(1);
  const routeChanged = Object.hasOwn(routes, destination);
  if (routeChanged) current = destination;
  all('.route').forEach((section) => { section.hidden = section.id !== current; });
  all('[data-route]').forEach((link) => {
    if (link.dataset.route === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  [find('#page-title').textContent, find('#intro').textContent] = routes[current];
  document.title = routes[current][0] + ' · Conecta Empleo';
  find('#guardados').hidden = destination !== 'guardados' && current !== 'primer-empleo';
  if (routeChanged || destination === 'inicio') window.scrollTo(0, 0);
  if (destination === 'ofertas') {
    find('#' + current + ' h2').scrollIntoView({ block: 'start' });
  }
  if (destination === 'guardados') find('#guardados h2').focus();
}

const dialog = find('#dialog');
const confirmButton = find('#confirm-dialog');
let dialogAction;

function openDialog(title, content, action, label = 'Guardar cambios') {
  find('#dialog-title').textContent = title;
  find('#dialog-content').replaceChildren(content);
  confirmButton.hidden = !action;
  confirmButton.textContent = label;
  dialogAction = action;
  dialog.showModal();
}

function paragraph(value) {
  const node = document.createElement('p');
  node.textContent = value;
  return node;
}

function edit(kind) {
  const settings = {
    profile: ['Perfil de ejemplo', 'Área de interés', 'profile'],
    skills: ['Editar habilidades', 'Habilidades separadas por comas', 'skills'],
    preferences: ['Cambiar preferencias', 'Sector de interés', 'preference'],
  };
  const [title, labelText, key] = settings[kind];
  const content = document.createElement('div');
  const label = document.createElement('label');
  label.textContent = labelText;
  let input;
  if (kind === 'preferences') {
    input = document.createElement('select');
    ['Automático', 'Logística', 'Operaciones'].forEach((sector) => input.add(new Option(sector)));
  } else {
    input = document.createElement('input');
    input.maxLength = 120;
    input.required = kind === 'skills';
  }
  input.value = state[key];
  label.append(input);
  content.append(label);
  if (kind === 'profile') {
    content.append(paragraph('Este perfil de ejemplo se guarda en tu navegador.'));
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'plain';
    reset.textContent = 'Restablecer datos de ejemplo';
    reset.onclick = () => {
      dialog.close();
      openDialog('Restablecer datos', paragraph('Se borrarán tus cambios en ofertas, perfil, habilidades y postulaciones de este navegador.'), () => {
        state = initial();
        notify('Datos restablecidos.');
        persist();
      }, 'Restablecer');
    };
    content.append(reset);
  }
  openDialog(title, content, () => {
    state[key] = input.value.trim();
    if (kind !== 'profile') {
      state.dismissed = false;
      find('#explanation').hidden = true;
    } else {
      find('#student-result').hidden = true;
    }
    notify(kind === 'skills' ? 'Habilidades actualizadas.' : 'Preferencias actualizadas.');
    persist();
  });
}

function details(id) {
  const job = jobs[id];
  const content = document.createElement('div');
  content.append(paragraph('Requisitos indispensables: ' + job.requirements));
  if (job.mode === 'Híbrida') content.append(paragraph('Modalidad híbrida: combina días presenciales y trabajo remoto.'));
  if (state.applications[id]) content.append(paragraph('Ya registraste esta postulación. Estado: ' + state.applications[id] + '.'));
  const canApply = job.salary && !state.applications[id];
  openDialog(job.title, content, canApply ? () => {
    state.applications[id] = 'Registrada';
    notify('Postulación de ejemplo registrada.');
    persist();
  } : null, 'Simular postulación');
}

function save(id) {
  const saved = state.saved.includes(id);
  state.saved = saved ? state.saved.filter((key) => key !== id) : [...state.saved, id];
  notify(saved ? 'Oferta quitada de guardados.' : 'Oferta guardada. Consulta la fecha de cierre en Guardados.');
  persist();
}

function render() {
  const operations = state.preference === 'Operaciones' ||
    (state.preference === 'Automático' && /procesos|indicadores/i.test(state.skills) && !/excel|inventario/i.test(state.skills));
  const sector = operations ? 'Operaciones' : 'Logística';
  const id = operations ? 'operaciones' : 'logistica';
  const job = jobs[id];
  const interest = find('#student-interest');
  interest.hidden = !state.profile;
  interest.textContent = state.profile ? 'Tu área de interés es ' + state.profile + '. Usa los requisitos de la oferta para evaluar si se ajusta a tu objetivo.' : '';
  find('#skills').textContent = state.skills;
  find('#sector').textContent = state.dismissed ? 'Sugerencia descartada' : sector;
  find('#dismiss-sector').hidden = state.dismissed;
  find('[data-result="explanation"]').hidden = state.dismissed;
  find('#explanation').textContent = state.preference === 'Automático'
    ? 'Tus habilidades de ejemplo (' + state.skills + ') se pueden aplicar a tareas de ' + sector.toLowerCase() + '. ' + (operations ? 'El seguimiento de indicadores ayuda a detectar retrasos.' : 'Por ejemplo, Excel ayuda a mantener un inventario actualizado.')
    : 'Elegiste explorar ' + sector.toLowerCase() + ' en tus preferencias. Revisa el requisito de la oferta para evaluar si encaja con tus habilidades.';
  find('#transition-job').textContent = job.title;
  find('#transition-requirement').textContent = 'Requisito: ' + job.requirements;
  find('#transition-details').dataset.details = id;
  find('#transition-save').dataset.save = id;
  find('#transition-course').textContent = 'Curso: Introducción a ' + sector.toLowerCase();
  find('#course-description').textContent = operations ? 'Practica el seguimiento de tareas e indicadores con un caso de ejemplo.' : 'Aprende a registrar entradas y salidas y a organizar un inventario en Excel.';
  all('[data-ai]').forEach((button) => {
    const enabled = state.ai[button.dataset.ai] !== false;
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? 'Desactivar IA' : 'Activar IA';
    find('[data-ai-body="' + button.dataset.ai + '"]').hidden = !enabled;
  });
  all('[data-save]').forEach((button) => {
    const saved = state.saved.includes(button.dataset.save);
    button.textContent = saved ? 'Quitar de guardados' : 'Guardar';
    button.setAttribute('aria-pressed', String(saved));
  });
  const saved = find('#saved');
  saved.replaceChildren();
  if (!state.saved.length) saved.append(paragraph('Guarda una oferta para consultar aquí su fecha de cierre.'));
  state.saved.forEach((key) => {
    const row = document.createElement('div');
    row.className = 'result';
    row.append(paragraph(jobs[key].title + ' · Cierre: ' + jobs[key].deadline));
    const remove = document.createElement('button');
    remove.className = 'secondary';
    remove.textContent = 'Quitar de guardados';
    remove.addEventListener('click', () => {
      save(key);
      find('#guardados h2').focus();
    });
    row.append(remove);
    saved.append(row);
  });
  find('#applications').replaceChildren(...Object.entries(state.applications).map(([key, status]) => {
    const item = document.createElement('li');
    item.textContent = jobs[key].title + ' · ' + status;
    return item;
  }));
}

find('#search').addEventListener('submit', (event) => {
  event.preventDefault();
  const filters = new FormData(event.currentTarget);
  const match = filters.get('experience') !== 'Con experiencia' && ['Todas', find('#practica').dataset.mode].includes(filters.get('mode'));
  find('#practica').hidden = !match;
  find('#empty').hidden = match;
  notify(match ? '1 oferta encontrada.' : 'No se encontraron ofertas.');
});

find('#recommend').addEventListener('click', () => {
  const salary = Number(find('#salary').value);
  const mode = find('#work-mode').value;
  const location = find('#location').value;
  const matches = Object.values(jobs).filter((job) => job.salary && job.salary >= salary &&
    (mode === 'Cualquiera' || job.mode === mode) &&
    (location === 'Cualquiera' || job.location === location)).sort((a, b) => b.salary - a.salary);
  const result = find('#recommendation');
  result.textContent = matches.length
    ? matches.map((job) => job.title + ' (' + job.mode.toLowerCase() + ', ' + job.location + ', S/ ' + job.salary.toLocaleString('en-US') + ')').join(' · ') + '. Coinciden con tus criterios y se ordenan de mayor a menor sueldo.'
    : 'Ninguna oferta cumple todos tus criterios. Puedes ajustar las preferencias.';
  result.hidden = false;
  notify('Recomendaciones actualizadas.');
});
all('#criteria select').forEach((select) => select.addEventListener('change', () => {
  find('#recommendation').hidden = true;
}));
find('#dismiss-sector').addEventListener('click', () => {
  state.dismissed = true;
  find('#explanation').hidden = true;
  notify('Sugerencia descartada.');
  persist();
  find('[data-edit="preferences"]').focus();
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { details: job, save: saved, edit: editor, ai, result, dismiss } = button.dataset;
  if (job) details(job);
  if (saved) save(saved);
  if (editor) edit(editor);
  if (ai) {
    state.ai[ai] = state.ai[ai] === false;
    notify(state.ai[ai] ? 'Asistente activado.' : 'Asistente desactivado.');
    persist();
  }
  if (result) {
    find('#' + result).hidden = false;
    notify('Resultado de la simulación disponible.');
  }
  if (dismiss) {
    find('#' + dismiss).hidden = true;
    find('[data-result="' + dismiss + '"]').focus();
    notify('Sugerencia descartada.');
  }
});
find('#close-dialog').addEventListener('click', () => dialog.close());
find('#dialog-form').addEventListener('submit', (event) => {
  event.preventDefault();
  dialog.close();
  dialogAction?.();
});
find('a[href="#perfil"]').addEventListener('click', (event) => {
  event.preventDefault();
  edit('profile');
});
find('a[href="#ofertas"]').addEventListener('click', () => {
  if (location.hash === '#ofertas') navigate();
});
window.addEventListener('hashchange', navigate);
render();
navigate();


