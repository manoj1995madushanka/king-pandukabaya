/** Everything on screen that nobody says aloud. Sinhala and English. */
import type { Language } from './lines'

export type Text = Record<Language, string>
const t = (si: string, en: string): Text => ({ si, en })

export const ui = {
  title: t('පණ්ඩුකාභය', 'Pandukabhaya'),
  subtitle: t('දඩයමට ලක් වූ කුමරු', 'The Hunted Prince'),
  chapter: t('පළමු පරිච්ඡේදය: පොකුණ', 'Chapter 1: The Pond'),
  chapters: t('පරිච්ඡේද', 'Chapters'),
  finished: t('ඉවරයි', 'Finished'),
  toTitle: t('මුල් පිටුව', 'Title page'),
  loadFailed: t('පරිච්ඡේදය ගේන්න බැරි වුණා. අන්තර්ජාල සම්බන්ධතාව බලලා ආයෙත් උත්සාහ කරන්න.', 'The chapter could not be loaded. Check your connection and try again.'),
  loading: t('පින්තාරු කරමින්...', 'Mixing the paints...'),
  begin: t('අරඹන්න', 'Begin'),
  continue: t('නැවතූ තැනින්', 'Continue'),
  next: t('ඊළඟ', 'Next'),
  skip: t('මඟ හරින්න', 'Skip'),
  resume: t('දිගටම', 'Resume'),
  restart: t('මුල සිට', 'Start again'),
  paused: t('විරාමය', 'Paused'),
  soundOn: t('හඬ: ඇත', 'Sound: on'),
  soundOff: t('හඬ: නැත', 'Sound: off'),
  otherLanguage: t('English', 'සිංහල'),
  pauseLabel: t('විරාමය', 'Pause'),
  diveLabel: t('කිමිදෙන්න', 'Dive'),
  breath: t('හුස්ම', 'Breath'),
  coming: t('මිනිස්සු ළං වෙති', 'The men are coming'),
  seen: t('පෙනෙනවා!', 'He can see you!'),
  caught: t('ඔවුන් ඔබව දුටුවා', 'They saw you'),
  noWebgl: t('මෙම බ්‍රවුසරයට ත්‍රිමාණ රූප පෙන්විය නොහැක. වෙනත් බ්‍රවුසරයක් උත්සාහ කරන්න.', 'This browser cannot show 3D graphics. Please try another one.'),

  goalPond: t('පොකුණට යන්න', 'Walk down to the pond'),
  goalCloth: t('සළුව ගල උඩ තියන්න', 'Put your cloth on the stone'),
  goalPods: t('නෙළුම් කරල් සොයන්න', 'Dive for the lotus pods'),
  goalLights: t('එළි දෙක පස්සේ යන්න', 'Follow the two lights'),
  goalRest: t('ටිකක් ඉන්න', 'Rest a moment'),
  goalOut: t('එළියට ගිහින් යාළුවන්ට කියන්න', 'Get out and warn your friends'),
  goalWarn: t('යාළුවන්ට කියන්න, ඊට පස්සේ ගහේ හැංගෙන්න', 'Warn your friends, then hide in the tree'),
  goalLate: t('වතුර යටට! ගහට යන්න!', 'Under the water! Get to the tree!'),
  goalHide: t('ඔහු එබෙන විට වතුර යට ඉන්න', 'Stay under while he looks in'),
  goalLeave: t('ඔවුන් ගියා. එළියට යන්න', 'They have gone. Swim out'),
  goalHome: t('ගෙදර යන්න', 'Go home'),
  friends: t('යාළුවෝ', 'Friends'),
  clothLeft: t('සළුව තවම ගල උඩ', 'Your cloth is still on the stone'),

  hintMove: t('ඇවිදින්න: W A S D. බලන්න: මූසිකය අදින්න. දුවන්න: Shift', 'Walk: W A S D. Look: drag the mouse. Run: Shift'),
  hintMoveTouch: t('ඇවිදින්න: වම් පැත්ත. බලන්න: දකුණු පැත්ත අදින්න', 'Walk: left thumb. Look: drag on the right'),
  hintDive: t('කිමිදෙන්න: Space ඔබාගෙන ඉන්න', 'Dive: hold Space'),
  hintDiveTouch: t('කිමිදෙන්න: බොත්තම ඔබාගෙන ඉන්න', 'Dive: hold the Dive button'),

  actDropCloth: t('සළුව තියන්න', 'Put down the cloth'),
  actTakeCloth: t('සළුව ගන්න', 'Take your cloth'),
  actWarn: t('දුවන්න කියන්න:', 'Warn'),
  actEnterTree: t('ගහ ඇතුළට යන්න', 'Slip inside the tree'),
  actLeaveTree: t('එළියට පීනන්න', 'Swim out'),

  chapter2: t('දෙවන පරිච්ඡේදය: එඬේරු', 'Chapter 2: The Herdsmen'),
  lowLabel: t('පහත් වෙන්න', 'Stay low'),
  hintLow: t('පහත් වෙන්න: Space ඔබාගෙන ඉන්න', 'Stay low: hold Space'),
  hintLowTouch: t('පහත් වෙන්න: බොත්තම ඔබාගෙන ඉන්න', 'Stay low: hold the Stay low button'),
  smelled: t('බල්ලට ගඳ දැනෙනවා!', 'The dog smells you!'),
  deerAlarm: t('මුවාට ඇහෙනවා!', 'The deer has noticed!'),
  choiceHide: t('හංගන්න', 'Hide it'),
  choiceTell: t('පොරොන්දුව කඩලා කියන්න', 'Break your promise and tell him'),
  senaTime: t('සේන කඳවුරට ළං වෙනවා', 'Sena is getting close to the camp'),

  fluteOn: t('දත්තගේ බටනලාව', 'Datta\'s flute'),
  fluteOff: t('බටනලාව නතර වුණා', 'The flute has stopped'),

  goalPromise: t('තාත්තාට පොරොන්දු වෙන්න', 'Give your foster-father your promise'),
  goalCamp: t('හරක් එක්ක කඳවුරට යන්න', 'Walk to the camp with the cattle'),
  goalLow: t('පහත් වෙලා සෝන ළඟට යන්න', 'Stay low and creep up to Sona'),
  goalTracks: t('මුවාගේ සලකුණු කියවන්න', 'Read the tracks of the deer'),
  goalDeer: t('මුවා ළඟට හොරෙන් යන්න', 'Creep up to the deer'),
  goalFire: t('ගෙදර ගිහින් ගින්දර ගේන්න', 'Go home and fetch fire'),
  goalAnswer: t('සේනට මොකද කියන්නේ?', 'What do you tell Sena?'),
  goalSena: t('සේන ළඟට යන්න', 'Reach Sena'),
  goalWayHome: t('අහු නොවී ගෙදර යන්න', 'Get home without being seen'),
  goalWayHomeSena: t('සේන එක්ක අහු නොවී ගෙදර යන්න', 'Bring Sena home without being seen'),
  goalEmptyCamp: t('කඳවුරට යන්න', 'Go to the camp'),
  goalCattle: t('හරක් ටික ගෙදර එක්කගෙන යන්න', 'Take the cattle home'),
  tracksRead: t('සලකුණු', 'Tracks'),

  actPromise: t('පොරොන්දු වෙන්න', 'Promise'),
  actRead: t('සලකුණ බලන්න', 'Look at the track'),
  actLook: t('ළඟින් බලන්න', 'Look closer'),
  actTalk: t('කතා කරන්න:', 'Talk to'),
  actReach: t('අල්ලගන්න:', 'Catch hold of'),
  actFlute: t('බටනලාව ගන්න', 'Pick up the flute'),

  chapter3: t('තෙවන පරිච්ඡේදය: ගුරුවරයා', 'Chapter 3: The Teacher'),
  strikeLabel: t('ගහන්න', 'Strike'),
  bowLabel: t('විදින්න', 'Shoot'),
  guardLabel: t('වළක්වන්න', 'Guard'),
  footing: t('හයිය', 'Footing'),
  knockedDown: t('ඔබ බිම වැටුණා', 'You were knocked down'),
  sunset: t('ඉර බහිනවා', 'The sun is going down'),
  villages: t('ගම්', 'Villages'),
  hintGuard: t('වළක්වන්න: Space ඔබාගෙන ඉන්න', 'Guard: hold Space'),
  hintGuardTouch: t('වළක්වන්න: බොත්තම ඔබාගෙන ඉන්න', 'Guard: hold the Guard button'),
  hintStrike: t('පහර වළක්වලා E ඔබන්න, නැත්නම් ක්ලික් කරන්න', 'Stop the blow, then press E or click'),
  hintStrikeTouch: t('පහර වළක්වලා ගහන්න', 'Stop the blow, then tap Strike'),
  hintFight: t('වළක්වන්න: Space. ගහන්න: E හෝ ක්ලික්', 'Guard: Space. Strike: E or click'),
  hintFightTouch: t('වළක්වන්න, ඊට පස්සේ ගහන්න', 'Guard first, then strike'),
  hintBow: t('විදින්න: E ඔබාගෙන, මූසිකයෙන් එල්ල කරලා, අතාරින්න', 'Shoot: hold E, aim by dragging the mouse, and let go'),
  hintBowTouch: t('විදින්න: බොත්තම ඔබාගෙන, ඇඟිල්ල අදිලා එල්ල කරලා, අතාරින්න', 'Shoot: hold the button, drag your thumb to aim, and let go'),

  goalPandula: t('පණ්ඩුල ළඟට යන්න', 'Walk to Pandula'),
  goalName: t('නුඹ කවුද කියලා කියන්න', 'Say who you are'),
  goalGuard: t('චන්දගේ පහර වළක්වන්න', 'Stop Canda\'s blows'),
  goalAnswerBlow: t('වළක්වලා ආපහු ගහන්න', 'Stop a blow, then strike back'),
  goalBout: t('චන්ද එක්ක පොර බදන්න', 'Fight Canda'),
  goalPots: t('කළගෙඩි වලට විදින්න', 'Shoot the clay pots'),
  goalVillages: t('ඉර බහින්න කලින් ගම් වලට උදව් කරන්න', 'Help the villages before the sun goes down'),
  goalMountain: t('කාස කන්දට යන්න', 'Go to Mount Kasa'),
  goalMen: t('මිනිස්සුන්ව එළවන්න', 'Make the men give up'),
  goalStones: t('වතුර යට ගල් අයින් කරන්න', 'Pull the stones out, under the water'),
  goalSmallTracks: t('පුංචි අඩි සලකුණු කියවන්න', 'Read the small footprints'),
  goalChuti: t('චූටිව හොයාගන්න', 'Find Chuti'),
  goalBringChuti: t('චූටිව තාත්තා ළඟට එක්කගෙන යන්න', 'Bring Chuti to her father'),
  goalRice: t('වී ගෙනියන මිනිස්සුන්ව එළවන්න', 'Stop the men who take the rice'),
  goalHunters: t('දඩයක්කාරයන්ට මුහුණ දෙන්න', 'Stand against the hunters'),
  goalFires: t('ගිනි මැදින් කන්දට නගින්න', 'Climb up, past the fires'),

  actName: t('"මම පණ්ඩුකාභය"', '"I am Pandukabhaya"'),
  actStone: t('ගල ඇදලා ගන්න', 'Pull out the stone'),
  actChuti: t('එක්කගෙන යන්න:', 'Take with you:'),
  actMountain: t('දවස ඉවරයි. කන්දට යන්න', 'End the day and go to the mountain'),
  actPlay: t('බටනලාව වයන්න', 'Play the flute'),

  endAll: t('හතර දෙනාම ගෙදර ආවා. මිනිස්සු කුමාරවරුන්ට බොරුවක් කීවා. කුමාරවරු එය විශ්වාස කළා.', 'All four came home. The men lied to the princes, and the princes believed them.'),
  endSome: t('ගෙදර ආවේ: {home}. ආපහු ආවේ නැත්තේ: {lost}.', '{home} came home. {lost} did not.'),
  endNone: t('වෙන කවුරුත් ගෙදර ආවේ නෑ. තමන් හැංගී සිටි තැන අබා කාටවත් කීවේ නෑ.', 'Nobody else came home. Aba never told anyone where he had been hiding.'),
  endClothKept: t('ගණන හරි ගියා. කුමාරවරු සැනසීමෙන් නිදාගත්තා. ඒ අවුරුදු පහකට විතරයි.', 'The count was right, and the princes slept well. For five years.'),
  endClothLeft: t('මිනිස්සු රතු සළුවක් අරගෙන ගියා. ඒ කාගෙද කියලා කවදා හරි කවුරුහරි අහයි.', 'The men took a red cloth away with them. One day somebody will ask whose it was.'),
  endHerdsmen: t('දත්තත් සෝනත් මිත්තත් ආපහු ආවේ නෑ.', 'Datta, Sona and Mitta did not come home.'),
  endLostHidden: t('සේනත් ආවේ නෑ. කකුල් රිදෙනවා කියලා නුඹ ඔහුට කීවා. ඒක ඇත්ත.', 'Nor did Sena. You told him that your feet were sore. It was true.'),
  endLostTold: t('සේනත් ආවේ නෑ. ඔහු ඔක්කොම දැනගෙන හිටියා. ඒත් එඬේරුන්ට කියන්න ගියා.', 'Nor did Sena. He knew, and he went to warn them all the same.'),
  endHomeHidden: t('සේන ඇහුවේ එක දෙයයි: "නුඹ දැනගෙන හිටියා නේද?" ඊට පස්සේ ඔහුට යන්න වුණා.', 'Sena asked only one thing: "You knew, didn\'t you?" Then he had to leave.'),
  endHomeTold: t('සේන රෑම ගියා. දැන් රහස දන්න දෙන්නෙක් ඉන්නවා.', 'Sena left in the night, and now two people carry the secret.'),
  endPromiseKept: t('එඬේරු ඔක්කොම මළා කියලා කුමාරවරු හිතනවා. ටික කාලෙකට ඔවුන් හොයන්නේ නෑ.', 'The princes believe that all the herdsmen are dead. For a while, they stop looking.'),
  endPromiseBroken: t('ඒත් ඔවුන් එනවා කියලා ඒ ගෙදර කවුරුහරි දැනගෙන හිටි බව මිනිස්සුන්ට තේරුණා. ඔවුන් ඉක්මනට ආපහු එයි.', 'But the men noticed that somebody in that house knew they were coming. They will soon be back.'),
  endHelped: t('{names} ඔහු එක්ක හිටියා. ඒ සල්ලි වලට නෙමෙයි.', '{names} stood beside him, and not for the money.'),
  endNobodyHelped: t('ගම් තුනෙන් කවුරුත් ආවේ නෑ. ඔහු ළඟ හිටියේ චන්ද විතරයි.', 'Nobody came from the three villages. Only Canda stood beside him.'),
  endLeftTank: t('වැවේ ගමේ අයට තමන්ගේ වේලිච්ච කුඹුරු දාලා යන්න වුණා.', 'The people of the tank had to leave their dry fields.'),
  endLeftForest: t('ගුත්තට දුවව හම්බ වුණේ පාන්දර. ඇය තනියම හිටියා. ඔහු කන්දට ආවේ නෑ.', 'Gutta found his daughter at dawn, all alone. He did not come to the mountain.'),
  endLeftRice: t('වී නැති වුණු ගමේ අය ඒ අවුරුද්දේ බඩගින්නේ හිටියා.', 'The village without its rice was hungry that year.'),
  endLeftNobody: t('එදා රෑ කුඹුරු වලට වතුර ආවා. චූටි ගෙදර නිදාගත්තා. වී ටික බේරුණා.', 'That night there was water in the fields. Chuti slept at home, and the rice was safe.'),
  endNamed: t('සෙන්පතියා කුමාරවරුන් ළඟට ගියා. දැන් ඔවුන් ඒ නම දන්නවා: පණ්ඩුකාභය.', 'The captain went to the princes. Now they know the name: Pandukabhaya.'),
  endNext: t('හතරවන පරිච්ඡේදය: රත්තරන් කොළ. ළඟදීම.', 'Chapter 4: The Golden Leaves. Still to come.'),
  again: t('නැවත සෙල්ලම් කරන්න', 'Play again'),
} satisfies Record<string, Text>

export type TextId = keyof typeof ui

/** Names in a row. Browsers can do this in English; many of them do not know Sinhala. */
export const listed = (names: string[], language: Language) =>
  language === 'en' ? new Intl.ListFormat('en').format(names) : [names.slice(0, -1).join(', '), ...names.slice(-1)].filter(Boolean).join(' සහ ')

export const prologue: Text[] = [
  t('පණ්ඩුවාසුදේව රජුට පුත්තු දස දෙනෙකුත්, චිත්තා නම් දුවකුත් සිටියා. ඇය දුටු නැණවත්තු මෙහෙම කීවා: "මැයගේ පුතා මාමලා මරා රජ වෙනවා."',
    'King Panduvasudeva had ten sons and one daughter, Citta. The wise men looked at the girl and said: "Her son will kill his uncles and take the throne."'),
  t('සහෝදරයෝ ඇයව එක්ටැම් ගෙයක සිර කළා. ඒත් ආදරය එතැනටත් මඟක් හොයාගත්තා.',
    'Her brothers locked her in a chamber built on a single pillar. Love found a way in.'),
  t('දරුවා පාවා දෙන්න සේවකයෝ දෙන්නෙක් එකඟ වුණේ නෑ. කුමාරවරු ඔවුන්ව මැරුවා. ඒත් ඔවුන් දරුවාව අත්හැරියේ නෑ.',
    'Two servants would not promise to betray the child. The princes had them killed. Even then, they did not leave him.'),
  t('ඔහු උපන් දවසේ චිත්තා ඔහුව කූඩයක තියලා රහසින් පිටත් කළා. ද්වාරමණ්ඩලයේ පවුලක් ඔහුව තමන්ගේ දරුවෙක් වගේ හැදුවා.',
    'On the day he was born, Citta sent him away in a basket. A family at Dvaramandalaka raised him as their own.'),
  t('ඒ අවුරුදු හතකට කලින්. ඔහු ජීවත් වෙනවා කියලා කුමාරවරු දැන් දැනගෙන.',
    'That was seven years ago. The princes have just learned that he is alive.'),
]

/** Before Chapter 2. What gave him away depends on the cloth in Chapter 1. */
export const yearsBetween = (clothKept: boolean): Text[] => [
  t('අවුරුදු පහක් කවුරුත් ආවේ නෑ. අබයි සේනයි සහෝදරයෝ වගේ හැදුණා. හැම උදේම ඔවුන් හරක් ටික තණබිමට එක්කගෙන ගියා.',
    'For five years nobody came. Aba and Sena grew up as brothers. Every morning they took the cattle out to the pasture.'),
  t('පොකුණේ දවසෙන් පස්සේ තාත්තා අබාට හැම දෙයක්ම කීවා: ඔහු කාගේ පුතෙක්ද, ඔහුව හොයන්නේ කවුද කියලා.',
    'After that day at the pond, his foster-father had told Aba everything: whose son he is, and who is looking for him.'),
  clothKept
    ? t('ඔහු මළා කියලා කුමාරවරු හිතුවා. ඊට පස්සේ මගියෙක් ඔවුන්ට එඬේරු කොල්ලෙක් ගැන කීවා. ඔහුට තිබුණේ කුමාරයෙක්ගේ මුහුණක්.',
      'The princes believed that he was dead. Then a traveller told them about a herd boy with the face of a prince.')
    : t('කුමාරවරු පොකුණෙන් ගත්තු රතු සළුව තියාගෙන හිටියා. ඒක කාගෙද කියලා මේ අවුරුද්දේ කවුරුහරි ඔවුන්ට කීවා.',
      'The princes had kept the red cloth from the pond. This year somebody told them whose it was.'),
  t('ඒ කොල්ලා කවුද කියලා හරියටම කාටවත් කියන්න බැරි වුණා. ඒ නිසා නියෝගය කෙටියි: එඬේරු ඔක්කොම මරන්න.',
    'Nobody could tell them which of the herd boys he was. So their order was a simple one: kill all the herdsmen.'),
]

/** Before Chapter 3. What became of Sena, and how the princes heard of Aba, depend on Chapter 2. */
export const fourYears = (sena: 'home' | 'lost', told: boolean): Text[] => [
  t('අවුරුදු හතරක් ගියා. අබා උස ගියා. දැන් හරක් ටික තණබිමට එක්කගෙන ගියේ ඔහු තනියම.',
    'Four years went by. Aba grew tall. Now he took the cattle out to the pasture alone.'),
  sena === 'home'
    ? t('සේන ඒ රෑ ගෙදරින් ගියා. ඔහු කොහේ හරි ජීවත් වෙනවා. ඒත් ගෙදර කවුරුත් දැන් ඔහුගේ නම කියන්නේ නෑ.',
      'Sena had left in the night. He is alive, somewhere far away. But at home nobody says his name any more.')
    : t('සේන ගෙදර ආවේ නෑ. අම්මා සෑහෙන කාලයක් ඔහුටත් බත් බෙදලා තිබ්බා. දැන් ගෙදර කවුරුත් ඔහුගේ නම කියන්නේ නෑ.',
      'Sena did not come home. For a long time his mother still put out his bowl. Now nobody at home says his name any more.'),
  told
    ? t('ඔවුන් එනවා කියලා දැනගෙන හිටපු ගෙදරක් තිබුණා. මිනිස්සුන්ට ඒක අමතක වුණේ නෑ. ඔවුන් හැම අවුරුද්දෙම ආපහු ආවා.',
      'One house had known that the men were coming. The men never forgot it. Every year they came back and asked again.')
    : t('එඬේරු ඔක්කොම මළා කියලා කුමාරවරු විශ්වාස කළා. බේරුණු කෙනා ගැන ඔවුන්ට ආරංචි වෙන්න අවුරුදු හතරක් ගියා.',
      'The princes believed that all the herdsmen were dead. It took them four years to hear about the one who lived.'),
  t('එතකොට අම්මාගෙන්, චිත්තාගෙන්, රහස් පණිවිඩයක් ආවා. ඒ එක්ක කාසි දාහක් තිබුණා. "මගේ පුතාව බේරගන්න."',
    'Then a secret message came from Citta, his mother, with a thousand pieces of money: "Take my son to safety."'),
  t('දකුණේ ගමක පණ්ඩුල කියලා උගත් පොහොසත් මනුස්සයෙක් ඉන්නවා. අබා ඔහු ළඟට යනවා. ඒත් තමන් කවුද කියලා කාටවත් කියන්නේ නෑ කියලා ඔහු පොරොන්දු වෙලා.',
    'In a village in the south lives a rich and learned man called Pandula. Aba is going to him. But he has promised to tell nobody who he is.'),
]
