/* 🧭 나침반 · Compass — Español */
window.COMPASS_I18N = window.COMPASS_I18N || {};
window.COMPASS_I18N.es = {
  code: 'es',
  native: 'Español',
  english: 'Spanish',
  locale: 'es-ES',
  htmlLang: 'es',
  brand: 'Brújula',

  ui: {
    heroH: 'Sabes cómo eres.<br>¿Por qué no avanza?',
    langTitle: 'Idioma',
    tagline: 'Cinco minutos te dan un código de cuatro letras y <b>si de verdad estás parado</b>.',
    chips: ['30 preguntas', '~5 min', 'Gratis'],
    feats: [
      { ico: 'code', tx: 'Un <b>código de cuatro letras</b> que se queda a la vista, estilo MBTI.' },
      { ico: 'flask', tx: 'Los ítems adaptan afirmaciones públicas del <b>Big Five (IPIP)</b> a cuatro ejes.' },
      { ico: 'check', tx: 'Tus puntajes van junto a <b>lo que de verdad intentaste este año</b>. Quien habla y quien prueba se separan.' }
    ],
    start: 'Empezar la prueba',
    mini: 'Sin registro. El resultado se queda en este dispositivo.',

    progress: '{n} de {total}',
    back: 'Atrás',
    qtag: 'Comprobación de conducta',
    scaleAgree: ['Nada', 'Poco', 'Ni sí ni no', 'Bastante', 'Mucho'],
    scaleFreq: ['Nunca', 'Casi nunca', 'A veces', 'A menudo', 'Casi siempre'],
    hintAgree: 'No hay respuestas correctas. Elige el lado más cercano a cómo eres ahora.',
    hintFreq: 'Piensa en los últimos doce meses.',

    eyebrow: 'Tu código',
    diag: 'Ahora mismo eres <b>{name}</b>.',
    axesTitle: 'Tus cuatro ejes',
    axesSub: '4 ejes',
    modeBadge: 'Prudente o detenido',
    trialLabel: 'Índice de intentos',
    stallLabel: 'Índice de parálisis',
    actionsTitle: 'Qué cambiar esta semana',
    actionsSub: '7 días',
    actionsHint: 'Lo marcado se guarda en este dispositivo.',
    retestTitle: 'Repite en seis semanas',
    retestBody: 'Un hábito tarda unas seis semanas en mostrar su forma. Si lo repites entonces, verás qué se movió.',
    retestDateLabel: 'Próxima prueba',
    saved: 'Este resultado está guardado en este dispositivo.',
    restart: 'Repetir la prueba',
    share: 'Copiar resultado',
    copied: 'Copiado',
    histTitle: 'Resultados anteriores',
    cmpSame: 'Mismo código que tu prueba del {date}.',
    cmpDiff: 'Tu prueba del {date} fue {prev}.',
    note: 'El código de cuatro letras es nuestra propia forma de resumir el Big Five, no un test publicado. La precisión depende de tu sinceridad al responder y del registro de conducta posterior. Esto es una brújula, no un veredicto.',
    foot: 'Los ítems adaptan afirmaciones públicas del IPIP (Big Five) a cuatro ejes. Es autoinforme, no un diagnóstico médico.'
  },

  axes: {
    1: { plus: 'Impulso', minus: 'Prudencia' },
    2: { plus: 'Actuar', minus: 'Planear' },
    3: { plus: 'Optimismo', minus: 'Alerta' },
    4: { plus: 'Gente', minus: 'Solo' }
  },

  items: {
    q1: 'Digo con claridad lo que pienso delante de otros.',
    q2: 'Cuando llega una idea, empiezo en ese momento.',
    q3: 'Tiendo a creer que las cosas saldrán bien.',
    q4: 'Estar con gente me da energía.',
    q5: 'En el último año empecé algo que nunca había hecho.',
    q6: 'Cuando quiero algo, empujo hasta conseguirlo.',
    q7: 'Antes de empezar, ordeno la secuencia y el método.',
    q8: 'Me preocupo primero incluso por cosas pequeñas.',
    q9: 'Necesito de verdad tiempo a solas.',
    q10: 'Lo que decidí que no funcionaría lo dejé pasar sin comprobarlo.',
    q11: 'Suelo ser el primero en levantar la mano para algo nuevo.',
    q12: 'Empiezo antes de estar listo y lo arreglo sobre la marcha.',
    q13: 'Creo que puedo volver a intentarlo después de fallar.',
    q14: 'Hablo primero incluso con quien acabo de conocer.',
    q15: 'En el último año terminé lo que empecé.',
    q16: 'Antes de decidir, pienso en cómo lo verán los demás.',
    q17: 'No empiezo hasta que todo está perfectamente listo.',
    q18: 'Pienso primero en el peor caso.',
    q19: 'Trabajar solo me resulta más cómodo que en grupo.',
    q20: 'Hay algo que fui dejando y nunca empecé.',
    q21: 'Si parece arriesgado, no lo hago aunque haya ganancia.',
    q22: 'Las manos se mueven antes de que haga un plan.',
    q23: 'Por lo general estoy ligero y tranquilo.',
    q24: 'Cuando algo cuesta, se lo digo a alguien enseguida.',
    q25: 'Aunque no estaba seguro, probé primero una versión pequeña.',
    q26: 'Espero a que otro dé el paso en lugar de darlo yo.',
    q27: 'Antes de aceptar algo, calculo cuánto tiempo llevará.',
    q28: 'Cuando empiezo a preocuparme, me dura mucho.',
    q29: 'Necesito ordenar las cosas a solas para encontrar la respuesta.',
    q30: 'Digo que algo es imposible aunque nunca lo haya probado.'
  },

  types: {
    DAOS: 'Pionero',
    DAOL: 'Competidor solitario',
    DAGS: 'Jefe de campo',
    DAGL: 'Agente libre',
    DPOS: 'Gran planificador',
    DPOL: 'Estratega ambicioso',
    DPGS: 'Comandante preciso',
    DPGL: 'Estratega solitario',
    RAOS: 'Impulsor cálido',
    RAOL: 'Impulsor silencioso',
    RAGS: 'Gestor fiable',
    RAGL: 'Guardián cuidadoso',
    RPOS: 'Consejero cercano',
    RPOL: 'Observador sereno',
    RPGS: 'Protector prudente',
    RPGL: 'Analista reflexivo'
  },

  pole: {
    D: 'Te mueves primero y ajustas después: decides rápido, aunque a veces preparas poco.',
    R: 'Revisas una vez más antes de moverte: decides más lento, pero rara vez te equivocas de forma grave.',
    A: 'Empiezas en cuanto llega la idea: los comienzos son rápidos y terminarlo es la verdadera prueba.',
    P: 'Necesitas el orden claro para avanzar: empiezas despacio, pero rara vez se cae a mitad.',
    O: 'Miras cómo podría salir bien, así que intentas a menudo, y a veces ves tarde el riesgo.',
    G: 'Miras lo que podría salir mal, así que no te llevas golpes grandes, y eso puede frenar el arranque.',
    S: 'Piensas hablando con la gente, así que rara vez te quedas mucho tiempo a solas con algo.',
    L: 'Necesitas ordenar las cosas a solas: muchas horas entre personas te gastan rápido.'
  },

  modes: {
    verified: {
      title: 'Ahora tu prudencia está comprobada',
      body: 'Tus respuestas van hacia la prudencia, y este año sí has intentado cosas (intentos {trial}, parálisis {stall}). No eres de los que dicen «no funciona» sin nada detrás: pruebas y luego juzgas. Lo que necesitas ahora no es más cuidado, sino dejar registro de lo que ya probaste.',
      actions: [
        'Escribe una cosa que intentaste este año y salió bien (5 minutos).',
        'Elige algo de lo que dices «no funciona» y sepáralo en lo que comprobaste y lo que nunca probaste.',
        'Lleva una cosa que ya probaste un paso más allá.'
      ]
    },
    stalled: {
      title: 'Ahora no es prudencia: estás detenido',
      body: 'Tus respuestas van hacia la prudencia, has intentado poco (intentos {trial}) y las señales de parálisis son altas (parálisis {stall}). Ese «no funciona» es más probablemente evitación que una conclusión comprobada. El prudente y el detenido dicen las mismas palabras; solo los separa el registro de intentos.',
      actions: [
        'Hoy, toma algo de lo que dices «no funciona» y haz la versión mínima de 30 minutos.',
        'Escribe las tres razones por las que no funciona y comprueba de verdad una.',
        'Esta semana pregunta diez minutos a alguien que ya lo haya hecho.'
      ]
    },
    impulsive: {
      title: 'Sí empiezas. Terminar es la prueba',
      body: 'Tu impulso para empezar es alto (intentos {trial}) y la señal de cierre es débil (parálisis {stall}). Con tantos intentos y sin elegir uno, los resultados se dispersan. Lo que necesitas ahora no es otro comienzo, sino una cosa llevada hasta el final.',
      actions: [
        'Elige una sola cosa abierta y haz solo esa durante siete días.',
        'Termina hoy una cosa que dejaste a medias y márcala.',
        'Esta semana anota las ideas nuevas y no empieces ninguna.'
      ]
    },
    momentum: {
      title: 'Ahora vas bien',
      body: 'Tienes intentos reales detrás (intentos {trial}) y pocas señales de parálisis (parálisis {stall}). Mantener este ritmo es la mayor ganancia disponible. No aceleres: sostén la línea.',
      actions: [
        'Decide hoy el siguiente paso de lo que estás haciendo.',
        'Pon en un número un resultado de este año.',
        'Una vez por semana, diez minutos: anota hasta dónde llegaste.'
      ]
    }
  }
};
