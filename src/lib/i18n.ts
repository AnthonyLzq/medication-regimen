export type Locale = 'es' | 'en' | 'pt';

export const LOCALES: Locale[] = ['es', 'en', 'pt'];

export const LOCALE_NAMES: Record<Locale, string> = {
  es: 'Español',
  en: 'English',
  pt: 'Português',
};

export const LOCALE_FLAGS: Record<Locale, string> = {
  es: '🇪🇸',
  en: '🇺🇸',
  pt: '🇧🇷',
};

export function pathForLocale(locale: Locale): string {
  return locale === 'en' ? '/' : `/${locale}/`;
}

export function localeFromPath(pathname: string): Locale {
  const segment = pathname.split('/').filter(Boolean)[0];
  return segment === 'es' || segment === 'pt' ? segment : 'en';
}

export type SectionKey = 'morning' | 'afternoon' | 'evening' | 'night';

export interface GanttMessages {
  titlePrefix: string;
  titleSummary: string;
  sections: Record<SectionKey, string>;
  noDuration: string;
  day: (days: number) => string;
}

export interface Messages {
  app: {
    title: string;
    subtitle: string;
    seoDescription: string;
    startDate: string;
    language: string;
  };
  table: {
    med: string;
    dose: string;
    hours: string;
    days: string;
    startDay: string;
    madrugada: string;
    madrugadaHint: string;
    actions: string;
    medPlaceholder: string;
    dosePlaceholder: string;
    daysPlaceholder: string;
    invalidHours: string;
    remove: (name: string) => string;
    add: string;
    clear: string;
    confirmClear: string;
    rowHint: string;
    helpTitle: string;
    helpHours: string;
    helpFrequency: string;
    helpEveryExample: string;
    helpEveryNote: string;
    helpTimesADay: string;
    helpNoDuration: string;
  };
  preview: {
    download: string;
    generating: string;
    copy: string;
    copied: string;
    showCode: string;
    hideCode: string;
    renderError: string;
    empty: string;
    copyError: string;
    fullscreen: string;
    close: string;
    zoomIn: string;
    zoomOut: string;
  };
  regimen: {
    label: string;
    name: string;
    add: string;
    remove: string;
    confirmRemove: string;
    defaultName: (n: number) => string;
    importedName: (n: number) => string;
  };
  import: {
    title: string;
    placeholder: string;
    button: string;
    error: string;
    hint: string;
    file: string;
  };
  gantt: GanttMessages;
}

export const MESSAGES: Record<Locale, Messages> = {
  es: {
    app: {
      title: 'Regímenes médicos',
      subtitle:
        'Tabla de recetas → gantt Mermaid en vivo. Se guarda solo en este navegador.',
      seoDescription:
        'Editor en vivo de regímenes médicos: cargá recetas, horarios y dosis en una tabla y descargá el gantt en PNG Full HD o copiá el código Mermaid.',
      startDate: 'Inicio del tratamiento',
      language: 'Idioma',
    },
    table: {
      med: 'Medicamento',
      dose: 'Dosis',
      hours: 'Horas',
      days: 'Días',
      startDay: 'Desde día',
      madrugada: 'Madrugada',
      madrugadaHint: 'Incluir dosis de madrugada (00–06h)',
      actions: 'Acciones',
      medPlaceholder: 'Salbutamol',
      dosePlaceholder: '2 inh',
      daysPlaceholder: 'sin indicar',
      invalidHours: 'Usá horas 0–23 o una frecuencia (4x, cada 6 horas)',
      remove: (name) => `Quitar ${name}`,
      add: '+ Agregar medicamento',
      clear: 'Limpiar tabla',
      confirmClear: '¿Borrar todos los medicamentos de la tabla?',
      rowHint:
        'Una fila por medicamento. Si la dosis cambia durante el día, usá una fila por dosis (por ejemplo: Prednisona 2 tab a las 8 y 1 tab a las 16). Para titulación usá «Desde día» contando desde 1: 0.6 por 7 días y 1.2 desde el día 8.',
      helpTitle: '¿Cómo cargo las horas?',
      helpHours: 'Horas exactas en formato 24h, separadas por coma:',
      helpFrequency: 'O una frecuencia que se expande sola:',
      helpEveryExample: 'cada 6 horas',
      helpEveryNote: 'cada N horas arranca a las 06h',
      helpTimesADay: 'veces al día',
      helpNoDuration: 'Si el médico no indicó duración, dejá Días vacío.',
    },
    preview: {
      download: 'Descargar PNG (Full HD)',
      generating: 'Generando…',
      copy: 'Copiar código',
      copied: '¡Copiado!',
      showCode: 'Ver código',
      hideCode: 'Ocultar código',
      renderError: 'Mermaid no pudo renderizar:',
      empty: 'Agregá un medicamento para ver el gantt.',
      copyError: 'No se pudo copiar al portapapeles',
      fullscreen: 'Pantalla completa',
      close: 'Cerrar',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
    },
    regimen: {
      label: 'Régimen guardado',
      name: 'Nombre del régimen',
      add: 'Nuevo',
      remove: 'Borrar',
      confirmRemove: '¿Borrar este régimen?',
      defaultName: (n) => `Régimen ${n}`,
      importedName: (n) => `Importado ${n}`,
    },
    import: {
      title: 'Importar Mermaid',
      placeholder: 'Pegá el código gantt de Mermaid…',
      button: 'Cargar como régimen nuevo',
      error: 'No se pudo interpretar el Mermaid: revisá que tenga tareas con fecha y duración.',
      hint: 'Se crea un régimen nuevo; el actual no se toca.',
      file: 'o subí un archivo (.mmd, .md, .txt)',
    },
    gantt: {
      titlePrefix: 'Tratamiento desde',
      titleSummary: 'Mañana 6-12h, Tarde 12-18h, Noche 18-24h',
      sections: {
        morning: 'Mañana',
        afternoon: 'Tarde',
        evening: 'Noche',
        night: 'Madrugada',
      },
      noDuration: 'duración no indicada',
      day: (days) => (days === 1 ? '1 dia' : `${days} dias`),
    },
  },
  en: {
    app: {
      title: 'Medication regimens',
      subtitle:
        'Prescription table → live Mermaid gantt. Saved only in this browser.',
      seoDescription:
        'Live medication regimen editor: enter prescriptions, schedules and doses in a table and download the gantt as Full HD PNG or copy the Mermaid code.',
      startDate: 'Treatment start',
      language: 'Language',
    },
    table: {
      med: 'Medication',
      dose: 'Dose',
      hours: 'Hours',
      days: 'Days',
      startDay: 'From day',
      madrugada: 'Overnight',
      madrugadaHint: 'Include overnight doses (00–06h)',
      actions: 'Actions',
      medPlaceholder: 'Salbutamol',
      dosePlaceholder: '2 inh',
      daysPlaceholder: 'not indicated',
      invalidHours: 'Use hours 0–23 or a frequency (4x, every 6 hours)',
      remove: (name) => `Remove ${name}`,
      add: '+ Add medication',
      clear: 'Clear table',
      confirmClear: 'Delete all medications from the table?',
      rowHint:
        'One row per medication. If the dose changes during the day, use one row per dose (e.g. Prednisone 2 tab at 8 and 1 tab at 16). For titration use "From day" counted from 1: 0.6 for 7 days and 1.2 from day 8.',
      helpTitle: 'How do I enter the hours?',
      helpHours: 'Exact hours in 24h format, comma separated:',
      helpFrequency: 'Or a frequency that expands by itself:',
      helpEveryExample: 'every 6 hours',
      helpEveryNote: 'every N hours starts at 06h',
      helpTimesADay: 'times a day',
      helpNoDuration: 'If the doctor did not indicate a duration, leave Days empty.',
    },
    preview: {
      download: 'Download PNG (Full HD)',
      generating: 'Generating…',
      copy: 'Copy code',
      copied: 'Copied!',
      showCode: 'Show code',
      hideCode: 'Hide code',
      renderError: 'Mermaid could not render:',
      empty: 'Add a medication to see the gantt.',
      copyError: 'Could not copy to the clipboard',
      fullscreen: 'Fullscreen',
      close: 'Close',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
    },
    regimen: {
      label: 'Saved regimen',
      name: 'Regimen name',
      add: 'New',
      remove: 'Delete',
      confirmRemove: 'Delete this regimen?',
      defaultName: (n) => `Regimen ${n}`,
      importedName: (n) => `Imported ${n}`,
    },
    import: {
      title: 'Import Mermaid',
      placeholder: 'Paste the Mermaid gantt code…',
      button: 'Load as new regimen',
      error: 'Could not parse the Mermaid: check that it has tasks with dates and durations.',
      hint: 'It creates a new regimen; the current one is kept.',
      file: 'or upload a file (.mmd, .md, .txt)',
    },
    gantt: {
      titlePrefix: 'Treatment starting',
      titleSummary: 'Morning 6-12h, Afternoon 12-18h, Evening 18-24h',
      sections: {
        morning: 'Morning',
        afternoon: 'Afternoon',
        evening: 'Evening',
        night: 'Night',
      },
      noDuration: 'duration not indicated',
      day: (days) => `${days} ${days === 1 ? 'day' : 'days'}`,
    },
  },
  pt: {
    app: {
      title: 'Regimes médicos',
      subtitle:
        'Tabela de receitas → gantt Mermaid ao vivo. Salvo apenas neste navegador.',
      seoDescription:
        'Editor ao vivo de regimes médicos: preencha receitas, horários e doses em uma tabela e baixe o gantt em PNG Full HD ou copie o código Mermaid.',
      startDate: 'Início do tratamento',
      language: 'Idioma',
    },
    table: {
      med: 'Medicamento',
      dose: 'Dose',
      hours: 'Horas',
      days: 'Dias',
      startDay: 'A partir do dia',
      madrugada: 'Madrugada',
      madrugadaHint: 'Incluir doses de madrugada (00–06h)',
      actions: 'Ações',
      medPlaceholder: 'Salbutamol',
      dosePlaceholder: '2 inh',
      daysPlaceholder: 'não indicado',
      invalidHours: 'Use horas 0–23 ou uma frequência (4x, a cada 6 horas)',
      remove: (name) => `Remover ${name}`,
      add: '+ Adicionar medicamento',
      clear: 'Limpar tabela',
      confirmClear: 'Apagar todos os medicamentos da tabela?',
      rowHint:
        'Uma linha por medicamento. Se a dose muda durante o dia, use uma linha por dose (por exemplo: Prednisona 2 comp às 8 e 1 comp às 16). Para titulação use "A partir do dia" contando desde 1: 0.6 por 7 dias e 1.2 a partir do dia 8.',
      helpTitle: 'Como preencho as horas?',
      helpHours: 'Horas exatas em formato 24h, separadas por vírgula:',
      helpFrequency: 'Ou uma frequência que se expande sozinha:',
      helpEveryExample: 'a cada 6 horas',
      helpEveryNote: 'a cada N horas começa às 06h',
      helpTimesADay: 'vezes ao dia',
      helpNoDuration: 'Se o médico não indicou duração, deixe Dias vazio.',
    },
    preview: {
      download: 'Baixar PNG (Full HD)',
      generating: 'Gerando…',
      copy: 'Copiar código',
      copied: 'Copiado!',
      showCode: 'Ver código',
      hideCode: 'Ocultar código',
      renderError: 'O Mermaid não conseguiu renderizar:',
      empty: 'Adicione um medicamento para ver o gantt.',
      copyError: 'Não foi possível copiar para a área de transferência',
      fullscreen: 'Tela cheia',
      close: 'Fechar',
      zoomIn: 'Aproximar',
      zoomOut: 'Afastar',
    },
    regimen: {
      label: 'Regime salvo',
      name: 'Nome do regime',
      add: 'Novo',
      remove: 'Apagar',
      confirmRemove: 'Apagar este regime?',
      defaultName: (n) => `Regime ${n}`,
      importedName: (n) => `Importado ${n}`,
    },
    import: {
      title: 'Importar Mermaid',
      placeholder: 'Cole o código gantt do Mermaid…',
      button: 'Carregar como novo regime',
      error: 'Não foi possível interpretar o Mermaid: verifique se tem tarefas com data e duração.',
      hint: 'Cria um novo regime; o atual é mantido.',
      file: 'ou envie um arquivo (.mmd, .md, .txt)',
    },
    gantt: {
      titlePrefix: 'Tratamento desde',
      titleSummary: 'Manhã 6-12h, Tarde 12-18h, Noite 18-24h',
      sections: {
        morning: 'Manhã',
        afternoon: 'Tarde',
        evening: 'Noite',
        night: 'Madrugada',
      },
      noDuration: 'duração não indicada',
      day: (days) => `${days} ${days === 1 ? 'dia' : 'dias'}`,
    },
  },
};
