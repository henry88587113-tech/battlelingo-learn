/* 🧭 나침반 · Compass — English */
window.COMPASS_I18N = window.COMPASS_I18N || {};
window.COMPASS_I18N.en = {
  code: 'en',
  native: 'English',
  english: 'English',
  locale: 'en-US',
  htmlLang: 'en',
  brand: 'Compass',

  ui: {
    heroH: 'You know your type.<br>So why is it stuck?',
    langTitle: 'Language',
    tagline: 'Five minutes gives you a four-letter code and <b>whether you are actually stopped</b>.',
    chips: ['30 questions', '~5 min', 'Free'],
    feats: [
      { ico: 'code', tx: 'A <b>four-letter code</b> that sticks at a glance, MBTI-style.' },
      { ico: 'flask', tx: 'Items are rebuilt from public <b>Big Five (IPIP)</b> statements onto four axes.' },
      { ico: 'check', tx: 'Your trait scores sit next to <b>what you actually tried this year</b>. Talkers and triers split apart.' }
    ],
    start: 'Start the check',
    mini: 'No sign-in. Your result stays on this device.',

    progress: '{n} of {total}',
    back: 'Back',
    qtag: 'Behaviour check',
    scaleAgree: ['Not at all', 'Not really', 'Neutral', 'Somewhat', 'Very much'],
    scaleFreq: ['Never', 'Rarely', 'Sometimes', 'Often', 'Almost always'],
    hintAgree: 'No right answers. Pick the side closer to who you are now.',
    hintFreq: 'Think about the past twelve months.',

    eyebrow: 'Your code',
    diag: 'Right now you are <b>{name}</b>.',
    axesTitle: 'Your four axes',
    axesSub: '4 axes',
    modeBadge: 'Cautious vs stopped',
    trialLabel: 'Trial index',
    stallLabel: 'Pause index',
    actionsTitle: 'Change these this week',
    actionsSub: '7 days',
    actionsHint: 'Ticked items are saved on this device.',
    retestTitle: 'Check again in six weeks',
    retestBody: 'Habits take about six weeks to show their shape. Retake it then and we will show what moved.',
    retestDateLabel: 'Next check',
    saved: 'This result is saved on this device.',
    restart: 'Take it again',
    share: 'Copy result',
    copied: 'Copied',
    histTitle: 'Past results',
    cmpSame: 'Same code as your check on {date}.',
    cmpDiff: 'Your check on {date} was {prev}.',
    note: 'The four-letter code is our own arrangement of the Big Five, not a published instrument. Accuracy depends on how honestly you answer and on the behaviour you record afterwards. This is a compass, not a verdict.',
    foot: 'Items are adapted from public-domain IPIP (Big Five) statements onto four axes. Self-report only; not a medical diagnosis.'
  },

  axes: {
    1: { plus: 'Drive', minus: 'Caution' },
    2: { plus: 'Act', minus: 'Plan' },
    3: { plus: 'Optimist', minus: 'Guard' },
    4: { plus: 'People', minus: 'Solo' }
  },

  items: {
    q1: 'I say what I think clearly in front of others.',
    q2: 'When an idea comes, I start on it right away.',
    q3: 'I tend to believe things will work out.',
    q4: 'Being around people gives me energy.',
    q5: 'In the past year, I started something I had never done before.',
    q6: 'When I want something, I push for it.',
    q7: 'Before starting, I set out the order and the method.',
    q8: 'I worry first even about small things.',
    q9: 'I really need time alone.',
    q10: 'Things I decided would not work, I moved past without checking.',
    q11: 'I am usually the first to raise my hand for something new.',
    q12: 'I start before I am ready and fix it as I go.',
    q13: 'I believe I can try again after failing.',
    q14: 'I speak first even to people I have just met.',
    q15: 'In the past year, I finished what I started.',
    q16: 'Before deciding, I think about how others will see it.',
    q17: 'I do not start until everything is perfectly ready.',
    q18: 'I think about the worst case first.',
    q19: 'I am more comfortable working alone than in a group.',
    q20: 'There is something I kept putting off and never started.',
    q21: 'If it looks risky, I do not do it even when there is gain.',
    q22: 'My hands move before I make a plan.',
    q23: 'I am usually light-hearted and at ease.',
    q24: 'When it is hard, I tell someone right away.',
    q25: 'Even without being sure, I tried a small version first.',
    q26: 'I wait for someone else to step up rather than stepping up myself.',
    q27: 'Before taking something on, I work out how long it will take.',
    q28: 'Once I start worrying, it lasts a long time.',
    q29: 'I need to sort things out alone to find an answer.',
    q30: 'I call something impossible even though I have never tried it.'
  },

  types: {
    DAOS: 'Pioneer',
    DAOL: 'Solo Contender',
    DAGS: 'Field Commander',
    DAGL: 'Free Agent',
    DPOS: 'Master Planner',
    DPOL: 'Ambitious Strategist',
    DPGS: 'Precision Commander',
    DPGL: 'Lone Strategist',
    RAOS: 'Warm Doer',
    RAOL: 'Quiet Doer',
    RAGS: 'Steady Manager',
    RAGL: 'Careful Guardian',
    RPOS: 'Gentle Adviser',
    RPOL: 'Calm Observer',
    RPGS: 'Safety Keeper',
    RPGL: 'Thoughtful Analyst'
  },

  pole: {
    D: 'You move first and adjust later, so decisions come fast while preparation can stay shallow.',
    R: 'You check once more before moving, so decisions come slower but you rarely get badly wrong.',
    A: 'You start the moment an idea lands, so beginnings are quick and finishing is the real test.',
    P: 'You need the order settled before you move, so starts are slow but things rarely collapse midway.',
    O: 'You look at how it could work, which keeps you trying often — and sometimes late to see the risk.',
    G: 'You look at what could go wrong, which keeps you from big losses — and can hold the start back.',
    S: 'You think out loud with people, so you rarely sit alone with something for long.',
    L: 'You need to sort things alone, so long stretches among people drain you quickly.'
  },

  modes: {
    verified: {
      title: 'Your caution right now has been tested',
      body: 'Your answers lean cautious, and you did actually try things this year (trial {trial}, pause {stall}). You are not the person who says "it will not work" with nothing behind it — you test, then judge. What you need now is not more care, but a record of what you have already tried.',
      actions: [
        'Write down one thing you tried this year that worked (5 minutes).',
        'Pick one thing you say will not work, and split it into what you checked and what you never tried.',
        'Take one thing you have tried one step further.'
      ]
    },
    stalled: {
      title: 'This is not caution right now — it is stopped',
      body: 'Your answers lean cautious, your real attempts are few (trial {trial}), and the pause signals are high (pause {stall}). That "it will not work" is more likely avoidance than a verdict you checked. The careful and the stopped say the same words; only the record of trying separates them.',
      actions: [
        'Today, take one thing you say will not work and do the 30-minute minimum version.',
        'Write the three reasons it will not work, then actually check one of them.',
        'This week, ask one person who has already done it for ten minutes.'
      ]
    },
    impulsive: {
      title: 'You do start. Finishing is the test',
      body: 'Your drive to begin is high (trial {trial}) and the finishing signal is weak (pause {stall}). With this many attempts and no single pick, results scatter. What you need now is not another start, but one thing carried to the end.',
      actions: [
        'Choose one open thing and do only that for the next seven days.',
        'Finish one unfinished thing today and tick it off.',
        'Write new ideas down this week; start none of them.'
      ]
    },
    momentum: {
      title: 'You are moving well right now',
      body: 'Real attempts are behind you (trial {trial}) and pause signals are low (pause {stall}). Holding this pace is the biggest gain available. Do not speed up — keep the line steady.',
      actions: [
        'Choose the next step for what you are doing now, today.',
        'Put one result from this year into a number.',
        'Once a week, ten minutes: note how far you got this week.'
      ]
    }
  }
};
