export interface StudyDay {
  day: number;
  week: 1 | 2;
  weekday: string;
  isRestDay?: boolean;
  itemIndex?: number; // 1-12 for Lesen & Hören links
  lesen?: {
    title: string;
    path: string;
  };
  exam?: {
    provider: 'Goethe' | 'Telc';
    title: string;
    path: string;
  };
}

export const STUDY_SCHEDULE: StudyDay[] = [
  // Week 1
  {
    day: 1,
    week: 1,
    weekday: 'Saturday',
    itemIndex: 1,
    lesen: {
      title: 'Klassischen Music',
      path: 'lesen/1.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B1 — Modellsatz Erwachsene',
      path: 'exams/Goethe/b1_modellsatz_erwachsene.pdf',
    },
  },
  {
    day: 2,
    week: 1,
    weekday: 'Sunday',
    itemIndex: 2,
    lesen: {
      title: 'Haustier',
      path: 'lesen/2.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B1 — Modellsatz Jugendliche',
      path: 'exams/Goethe/b1_modellsatz_jugendliche.pdf',
    },
  },
  {
    day: 3,
    week: 1,
    weekday: 'Monday',
    itemIndex: 3,
    lesen: {
      title: 'Tee im Alltag',
      path: 'lesen/3.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B1 — Übungssatz Erwachsene',
      path: 'exams/Goethe/B1_Uebungssatz_Erwachsene.pdf',
    },
  },
  {
    day: 4,
    week: 1,
    weekday: 'Tuesday',
    itemIndex: 4,
    lesen: {
      title: 'Freundschaften',
      path: 'lesen/4.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B1 — Übungssatz Jugendliche',
      path: 'exams/Goethe/B1_Uebungssatz_Jugendliche.pdf',
    },
  },
  {
    day: 5,
    week: 1,
    weekday: 'Wednesday',
    itemIndex: 5,
    lesen: {
      title: 'Perfumes',
      path: 'lesen/5.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B2 — Modellsatz Erwachsene',
      path: 'exams/Goethe/b2_modellsatz_erwachsene.pdf',
    },
  },
  {
    day: 6,
    week: 1,
    weekday: 'Thursday',
    itemIndex: 6,
    lesen: {
      title: 'Marvel',
      path: 'lesen/6.html',
    },
    exam: {
      provider: 'Goethe',
      title: 'Goethe-Zertifikat B2 — Modellsatz Jugendliche',
      path: 'exams/Goethe/b2_modellsatz_jugendliche.pdf',
    },
  },
  {
    day: 7,
    week: 1,
    weekday: 'Friday',
    isRestDay: true,
  },

  // Week 2
  {
    day: 8,
    week: 2,
    weekday: 'Saturday',
    itemIndex: 7,
    lesen: {
      title: 'Handgemachte Dinge',
      path: 'lesen/7.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B1',
      path: 'exams/Telc/Telc_B1.pdf',
    },
  },
  {
    day: 9,
    week: 2,
    weekday: 'Sunday',
    itemIndex: 8,
    lesen: {
      title: 'Kleine Rituale',
      path: 'lesen/8.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B1-B2 Pflege',
      path: 'exams/Telc/Telc_B1-B2_pflege.pdf',
    },
  },
  {
    day: 10,
    week: 2,
    weekday: 'Monday',
    itemIndex: 9,
    lesen: {
      title: 'Harry Potter',
      path: 'lesen/9.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B1-B2 Beruf',
      path: 'exams/Telc/Telc_B1-B2-beruf.pdf',
    },
  },
  {
    day: 11,
    week: 2,
    weekday: 'Tuesday',
    itemIndex: 10,
    lesen: {
      title: 'Landkarten',
      path: 'lesen/10.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B1+ Beruf',
      path: 'exams/Telc/Telc_B1plus_beruf.pdf',
    },
  },
  {
    day: 12,
    week: 2,
    weekday: 'Wednesday',
    itemIndex: 11,
    lesen: {
      title: 'Zufällen',
      path: 'lesen/11.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B2 Beruf Übungstest',
      path: 'exams/Telc/Telc_b2_beruf_uebungstest.pdf',
    },
  },
  {
    day: 13,
    week: 2,
    weekday: 'Thursday',
    itemIndex: 12,
    lesen: {
      title: 'Schokolade',
      path: 'lesen/12.html',
    },
    exam: {
      provider: 'Telc',
      title: 'Telc-Zertifikat — Telc B2 Übungstest',
      path: 'exams/Telc/Telc_B2_uebungstest.pdf',
    },
  },
  {
    day: 14,
    week: 2,
    weekday: 'Friday',
    isRestDay: true,
  },
];

export const TOTAL_REQUIRED_TASKS = STUDY_SCHEDULE.filter((d) => !d.isRestDay).length * 3;
