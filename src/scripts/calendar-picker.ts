import { serializeCalendar } from '../lib/calendar.js';

const picker = document.querySelector<HTMLElement>('.calendar-picker');
const selection = picker?.querySelector<HTMLElement>('[data-calendar-selection]');
const counter = picker?.querySelector<HTMLElement>('[data-calendar-count]');
const toggle = picker?.querySelector<HTMLButtonElement>('[data-calendar-toggle]');
const google = picker?.querySelector<HTMLButtonElement>('[data-calendar-google]');
const dialog = picker?.querySelector<HTMLDialogElement>('dialog');
const googleEvents = picker?.querySelector('[data-google-events]');
const feedback = picker?.querySelector<HTMLElement>('[data-calendar-feedback]');
const dialogFeedback = picker?.querySelector<HTMLElement>('[data-calendar-dialog-feedback]');

if (picker && selection && counter && toggle && google && dialog && googleEvents && feedback && dialogFeedback) {
  type CalendarEntry = Parameters<typeof serializeCalendar>[0][number] & {
    label: string;
    displayDate: string;
    google: string;
  };
  const events: CalendarEntry[] = JSON.parse(picker.dataset.events ?? '[]');
  const boxes = [...selection.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const downloads = [...selection.querySelectorAll<HTMLButtonElement>('[data-calendar-download]')];
  const selected = () => events.filter((_, index) => boxes[index]?.checked);
  const filename = picker.dataset.filename ?? 'praxis-fechas.ics';
  let feedbackTimeout: number;

  const update = () => {
    const count = selected().length;
    counter.textContent = count === 1 ? '1 seleccionada' : count + ' seleccionadas';
    toggle.textContent = count === events.length ? 'Deseleccionar todas' : 'Seleccionar todas (' + events.length + ')';
    google.disabled = count === 0;
    downloads.forEach(button => { button.disabled = count === 0; });
  };

  const announce = (message: string) => {
    const target = dialog.open ? dialogFeedback : feedback;
    window.clearTimeout(feedbackTimeout);
    feedback.textContent = '';
    dialogFeedback.textContent = '';
    target.textContent = message;
    feedbackTimeout = window.setTimeout(() => { target.textContent = ''; }, 2000);
  };

  toggle.addEventListener('click', () => {
    const check = selected().length < events.length;
    boxes.forEach(box => { box.checked = check; });
    update();
  });
  selection.addEventListener('change', update);

  downloads.forEach(button => button.addEventListener('click', () => {
    const entries = selected();
    if (!entries.length) return;
    const url = URL.createObjectURL(new Blob([serializeCalendar(entries)], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    announce('Archivo de calendario listo.');
  }));

  google.addEventListener('click', () => {
    const entries = selected();
    if (entries.length === 1) {
      window.open(entries[0].google, '_blank', 'noopener,noreferrer');
      announce('Abriendo Google Calendar.');
    } else if (entries.length > 1) {
      googleEvents.replaceChildren(...entries.map(event => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = event.google;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = event.label;
        const date = document.createElement('small');
        date.textContent = event.displayDate;
        link.append(date);
        item.append(link);
        return item;
      }));
      dialog.showModal();
    }
  });

  update();
  selection.hidden = false;
  counter.hidden = false;
  const openFromLink = () => {
    picker.open = true;
    picker.querySelector('summary')?.focus({ preventScroll: true });
  };
  document.querySelectorAll('a[href="#guardar-fechas"]').forEach(link => {
    link.addEventListener('click', openFromLink);
  });
  if (location.hash === '#guardar-fechas') picker.open = true;
}
