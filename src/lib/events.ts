// Événements du calendrier : lus au build dans les pages `evenement-<n>-*.json` extraites de l'ancien site.
// Les dates y figurent sous la forme « Le 20/12/2026 de 14h30 à 17h00 » ou « Du 07/11/2026 au 15/11/2026 ».
interface EventPage {
  path: string;
  title: string;
  heading?: string;
  html: string;
}

export interface CalendarEvent {
  href: string;
  title: string;
  start: string; // AAAA-MM-JJ
  end: string; // AAAA-MM-JJ
}

const iso = (d: string) => d.split('/').reverse().join('-');

export function getCalendarEvents(): CalendarEvent[] {
  const modules = import.meta.glob<{ default: EventPage }>('../content/pages/evenement-[0-9]*.json', { eager: true });
  const events: CalendarEvent[] = [];
  for (const { default: page } of Object.values(modules)) {
    const text = page.html.replace(/<[^>]+>/g, ' ');
    const m = text.match(/\b(?:Le|Du)\s+(\d{2}\/\d{2}\/\d{4})(?:[^\d]{0,12}\d{2}h\d{2})?(?:\s+au\s+(\d{2}\/\d{2}\/\d{4}))?/);
    if (!m) continue;
    const start = iso(m[1]);
    events.push({ href: `/${page.path}.html`, title: (page.heading || page.title).trim(), start, end: m[2] ? iso(m[2]) : start });
  }
  return events.sort((a, b) => a.start.localeCompare(b.start));
}
