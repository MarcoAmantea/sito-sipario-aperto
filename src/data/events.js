export const events = [{
  id: 'voci-di-dentro',
  title: 'Le voci di dentro',
  author: 'Eduardo De Filippo',
  type: 'Spettacoli',
  image: '/covers/voci.jpg',
  start: '2025-10-03',
  end: '2025-10-19',
  dates: '3, 4, 5, 11, 12, 17, 18, 19 ottobre 2025',
  times: 'Venerdì e sabato 21:00 · Domenica 18:30',
  description: 'Un sogno, un sospetto, una famiglia. Nella Napoli del dopoguerra, Eduardo intreccia ironia e inquietudine in una commedia sul confine sottile tra verità e apparenza.'
}, {
  id: 'medico-dei-pazzi',
  title: 'Il medico dei pazzi',
  author: 'Eduardo Scarpetta',
  type: 'Spettacoli',
  image: '/covers/medico-pazzi.jpg',
  start: '2025-12-05',
  end: '2025-12-28',
  dates: '5, 6, 7, 13, 14, 19, 20, 21, 25, 26, 27, 28 dicembre 2025',
  times: 'Venerdì e sabato 21:00 · Domenica 18:30 · 25 e 26 dicembre 20:00',
  description: 'Felice Sciosciammocca e una pensione piena di equivoci: il mondo comico di Scarpetta prende vita tra personaggi irresistibili e incontri imprevedibili.',
  note: 'Il 27 dicembre: Auditorium Sant’Alfonso Maria De’ Liguori.'
}, {
  id: 'romeo-giulietta',
  title: 'Romeo e Giulietta',
  author: 'William Shakespeare',
  type: 'Spettacoli',
  image: '/romeo.jpg',
  start: '2026-02-01',
  end: '2026-02-28',
  dates: '1, 7, 8, 13, 14, 15, 21, 22, 27, 28 febbraio 2026',
  times: 'Venerdì e sabato 21:00 · Domenica 18:30',
  description: 'Due giovani, due famiglie, un amore più grande dell’odio. La tragedia di Shakespeare incontra il nostro palcoscenico.'
}, {
  id: 'laboratorio-teatrale',
  title: 'Laboratorio teatrale',
  author: 'Con Carmine De Pascale',
  type: 'Laboratori',
  image: '/lab.png',
  start: '2025-10-30',
  end: '2026-06-25',
  dates: '30 ottobre 2025 – 25 giugno 2026',
  times: 'Giovedì 18:00–19:30',
  description: 'Voce, corpo e presenza scenica. Un percorso pratico tra esercizi, improvvisazione e lavoro di gruppo per scoprire il linguaggio del teatro.'
}, {
  id: 'scannasurice',
  title: 'Scannasurice – Frammenti',
  author: 'Enzo Moscato · Imma Villa',
  type: 'Ospiti',
  image: '/scanna.jpg',
  start: '2025-10-25',
  end: '2025-10-25',
  dates: '25 ottobre 2025',
  description: 'Omaggio a Enzo Moscato, interpretato e diretto da Imma Villa.'
}, {
  id: 'popcord',
  title: 'Popcord',
  author: 'Luca Petrosino',
  type: 'Ospiti',
  image: '/luca.jpeg',
  start: '2025-10-26',
  end: '2025-10-26',
  dates: '26 ottobre 2025',
  description: 'Uno spettacolo musicale di Luca Petrosino.'
}, {
  id: 'grisaglia-blu',
  title: 'Grisaglia Blu',
  author: 'Sergio Velitti',
  type: 'Ospiti',
  image: '/grisaglia.jpg',
  start: '2025-10-31',
  end: '2025-10-31',
  dates: '31 ottobre 2025',
  description: 'Regia di Nello Pepe, con Maria Pia Iannuzzi.'
}];
export function isPast(event, now = new Date()) {
  return new Date(event.end + 'T23:59:59') < now;
}
export function period(event) {
  return new Intl.DateTimeFormat('it-IT', {
    month: 'long',
    year: 'numeric'
  }).format(new Date(event.start + 'T12:00:00'));
}
