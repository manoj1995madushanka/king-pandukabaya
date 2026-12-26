/** Everything on screen that nobody says aloud. Sinhala and English. */
import type { Language } from './lines'

export type Text = Record<Language, string>
const t = (si: string, en: string): Text => ({ si, en })

export const ui = {
  title: t('පණ්ඩුකාභය', 'Pandukabhaya'),
  subtitle: t('දඩයමට ලක් වූ කුමරු', 'The Hunted Prince'),
  chapter: t('පළමු පරිච්ඡේදය: පොකුණ', 'Chapter 1: The Pond'),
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

  endAll: t('හතර දෙනාම ගෙදර ආවා. මිනිස්සු කුමාරවරුන්ට බොරුවක් කීවා. කුමාරවරු එය විශ්වාස කළා.', 'All four came home. The men lied to the princes, and the princes believed them.'),
  endSome: t('ගෙදර ආවේ: {home}. ආපහු ආවේ නැත්තේ: {lost}.', '{home} came home. {lost} did not.'),
  endNone: t('වෙන කවුරුත් ගෙදර ආවේ නෑ. තමන් හැංගී සිටි තැන අබා කාටවත් කීවේ නෑ.', 'Nobody else came home. Aba never told anyone where he had been hiding.'),
  endClothKept: t('ගණන හරි ගියා. කුමාරවරු සැනසීමෙන් නිදාගත්තා. ඒ අවුරුදු පහකට විතරයි.', 'The count was right, and the princes slept well. For five years.'),
  endClothLeft: t('මිනිස්සු රතු සළුවක් අරගෙන ගියා. ඒ කාගෙද කියලා කවදා හරි කවුරුහරි අහයි.', 'The men took a red cloth away with them. One day somebody will ask whose it was.'),
  endNext: t('දෙවන පරිච්ඡේදය: එඬේරු. ළඟදීම.', 'Chapter 2: The Herdsmen. Still to come.'),
  again: t('නැවත සෙල්ලම් කරන්න', 'Play again'),
} satisfies Record<string, Text>

export type TextId = keyof typeof ui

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
