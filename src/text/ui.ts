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

  chapter4: t('හතරවන පරිච්ඡේදය: රත්තරන් කොළ', 'Chapter 4: The Golden Leaves'),
  orderStay: t('මෙතන ඉන්න!', 'Stay here!'),
  orderFollow: t('මගේ පස්සේ එන්න!', 'Follow me!'),
  ownMen: t('මිනිස්සු', 'Men'),
  brothersSafe: t('බේරුණු සහෝදරයෝ', 'Brothers saved'),
  candaThere: t('චන්ද එයා ළඟ', 'Canda has reached him'),
  knockedOver: t('මිනිස්සු ඔබව උස්සගෙන යනවා', 'Your men carry you away'),
  hintOrder: t('Q: "මෙතන ඉන්න" සහ "මගේ පස්සේ එන්න"', 'Q: "Stay here" and "Follow me"'),
  hintOrderTouch: t('උඩම බොත්තම: "මෙතන ඉන්න" සහ "මගේ පස්සේ එන්න"', 'The top button: "Stay here" and "Follow me"'),
  hintStay: t('ඔවුන් දිහාට හැරිලා Q ඔබන්න: "මෙතන ඉන්න!"', 'Turn towards them and press Q: "Stay here!"'),
  hintStayTouch: t('ඔවුන් දිහාට හැරිලා "මෙතන ඉන්න!" ඔබන්න', 'Turn towards them and tap "Stay here!"'),
  hintFollow: t('Q ඔබන්න: "මගේ පස්සේ එන්න!". ඊට පස්සේ ඔවුන් මැදට යන්න', 'Press Q: "Follow me!". Then walk right into them'),
  hintFollowTouch: t('"මගේ පස්සේ එන්න!" ඔබලා ඔවුන් මැදට යන්න', 'Tap "Follow me!", then walk right into them'),

  goalWagon: t('කරත්තය ළඟට යන්න', 'Walk to the wagon'),
  goalLeaves: t('නුග කොළ එකතු කරන්න', 'Pick up banyan leaves'),
  goalBringLeaves: t('කොළ පාලිට දෙන්න', 'Bring the leaves to Pali'),
  goalFeed: t('මිනිස්සුන්ට කෑම දෙන්න', 'Bring food to your men'),
  goalPromisePali: t('පාලිට මොකද කියන්නේ?', 'What do you tell Pali?'),
  goalStay: t('ඔවුන් එනවා. මිනිස්සුන්ව නවත්තන්න', 'They are coming. Make your men stand'),
  goalHold: t('පෙළ තියාගන්න', 'Hold the line'),
  goalLead: t('ඔවුන්ට හති! මිනිස්සුන්ව එක්කගෙන යන්න', 'They are out of breath! Lead your men into them'),
  goalSoldiers: t('හේවායන්ව එළවන්න', 'Drive the soldiers away'),
  goalFlags: t('පාලි ඇන්ද කොඩි බලන්න', 'Look at the flags that Pali has drawn'),
  goalCanda: t('චන්ද එක්ක කතා කරන්න', 'Talk to Canda'),
  goalSleep: t('ගින්දර ළඟ නිදාගන්න', 'Lie down by the fire'),
  goalBrothers: t('චන්දට කලින් සහෝදරයෝ ළඟට යන්න', 'Reach the brothers before Canda does'),
  goalCousin: t('ඔහු තනියම. ඔහුට කතා කරන්න', 'He is alone. Talk to him'),
  goalLostFlags: t('බිම වැටුණු කොඩි ගන්න', 'Pick up the fallen flags'),
  goalFather: t('ඔවුන්ගේ තාත්තා ළඟට යන්න', 'Go to their father'),
  goalRiver: t('ඔරු ළඟට යන්න', 'Walk down to the boats'),

  actLeaf: t('නුග කොළයක් ගන්න', 'Pick up a leaf'),
  actGive: t('කොළ දෙන්න:', 'Give the leaves to'),
  actFeed: t('කෑම දෙන්න', 'Give them food'),
  actGold: t('රත්තරන් කොළය ගන්න', 'Pick up the golden leaf'),
  actSleep: t('නිදාගන්න', 'Lie down'),
  actCousin: t('"කඩුව බිම තියන්න"', '"Put down your sword"'),
  actFlag: t('කොඩිය ගන්න', 'Pick up the flag'),
  actFlags: t('කොඩි දෙන්න', 'Give him the flags'),
  actSword: t('කඩුව දෙන්න', 'Give him the sword'),
  actBoat: t('ඔරුවට නගින්න', 'Step into the boat'),
  choicePromise: t('වචනේ දෙන්න', 'Give her your word'),
  choiceTry: t('දන්න තරම විතරක් කියන්න', 'Say only what you are sure of'),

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
  endSonsAll: t('සහෝදරයෝ පස්දෙනාම තාත්තා එක්ක ගෙදර ගියා. එදා රෑ ඒ ගෙදර හිස් වුණේ එක තැනයි: පාලිගේ තැන.', 'All five brothers went home with their father. That night only one place in the house was empty: Pali\'s.'),
  endSonsSome: t('{home} තාත්තා එක්ක ගෙදර ගියා. {lost} ආපහු ගියේ නෑ.', '{home} went home with Girikandasiva. {lost} did not.'),
  endSonsNone: t('ගිරිකණ්ඩසිව තනියම ගෙදර ගියා. ඔහුගේ අතේ කොඩි පහක් තිබුණා.', 'Girikandasiva went home alone, with five flags in his arms.'),
  endMen: t('මුල් දවසේ ඉඳන් නුඹ ළඟ සටන් කළ අයගෙන් {n} නුඹ එක්ක ගඟෙන් එගොඩ වුණා.', 'Of those who fought beside you from the first day, {n} crossed the river with you.'),
  endNoMen: t('මුල් දවසේ ඉඳන් නුඹ ළඟ සටන් කළ කවුරුත් නුඹ එක්ක ගඟෙන් එගොඩ වුණේ නෑ.', 'Of those who fought beside you from the first day, nobody crossed the river with you.'),
  endPromiseAll: t('නුඹ පාලිට දුන්න වචනේ රැක්කා. රත්තරන් කොළය තවමත් ඇය ළඟ.', 'You gave Pali your word, and you kept it. She still has the golden leaf.'),
  endPromiseSome: t('ඔවුන් ජීවත් වෙයි කියලා නුඹ පොරොන්දු වුණා. පාලි ආයෙත් ඒ ගැන කතා කළේ නෑ. ඒත් ඇයට ඒක අමතක වුණේ නෑ.', 'You had promised that they would live. Pali did not speak of it again. But she did not forget it.'),
  endPromiseNone: t('ඔවුන් ජීවත් වෙයි කියලා නුඹ පොරොන්දු වුණා. පාලි ඔරුවේ අනිත් කෙළවරේ ඉඳන් ආපහු බැලුවා.', 'You had promised that they would live. Pali sat at the other end of the boat, and looked back.'),
  endTryAll: t('නුඹ කිව්වේ උත්සාහ කරන්නම් කියලා විතරයි. එදායින් පස්සේ නුඹ කියන හැම දෙයක්ම පාලි විශ්වාස කළා.', 'You had only said that you would try. From that day on, Pali believed everything you said.'),
  endTrySome: t('නුඹ උත්සාහ කළා. පාලි ඒක දැක්කා. එදා රෑ ඇය ඇඬුවා. නුඹට ඇය ළඟ වාඩි වෙන්න ඉඩ දුන්නා.', 'You tried, and Pali saw it. That night she cried, and she let you sit beside her.'),
  endTryNone: t('නුඹ කිව්වේ උත්සාහ කරන්නම් කියලා. නුඹ ඒක කළාද කියලා පාලි කවදාවත් ඇහුවේ නෑ.', 'You had said that you would try. Pali never asked you whether you had.'),
  endNext: t('පස්වන පරිච්ඡේදය: සුදු වෙළඹ. ළඟදීම.', 'Chapter 5: The White Mare. Still to come.'),
  again: t('නැවත සෙල්ලම් කරන්න', 'Play again'),
} satisfies Record<string, Text>

export type TextId = keyof typeof ui

/** Names in a row. Browsers can do this in English; many of them do not know Sinhala. */
export const listed = (names: string[], language: Language) =>
  language === 'en' ? new Intl.ListFormat('en').format(names) : [names.slice(0, -1).join(', '), ...names.slice(-1)].filter(Boolean).join(' සහ ')

/** How many people, in words, because the voice cannot read digits. From one to twelve. */
const PEOPLE: readonly Text[] = [
  t('එක්කෙනෙක්', 'one'), t('දෙන්නෙක්', 'two'), t('තුන්දෙනෙක්', 'three'), t('හතරදෙනෙක්', 'four'), t('පස්දෙනෙක්', 'five'), t('හයදෙනෙක්', 'six'),
  t('හත්දෙනෙක්', 'seven'), t('අටදෙනෙක්', 'eight'), t('නවදෙනෙක්', 'nine'), t('දහදෙනෙක්', 'ten'), t('එකොළොස්දෙනෙක්', 'eleven'), t('දොළොස්දෙනෙක්', 'twelve'),
]
/** How many of those who ate from the golden leaves are still with him. */
export const menStill = (men: number): Text => {
  const many = PEOPLE[Math.min(men, PEOPLE.length) - 1]
  return many ? t(ui.endMen.si.replace('{n}', many.si), ui.endMen.en.replace('{n}', many.en)) : ui.endNoMen
}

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

/** Before Chapter 4. `friends` came from the villages that he helped in Chapter 3. */
export const hungryYears = (friends: Record<Language, string>[]): Text[] => [
  friends.length
    ? t(`කාස කන්දෙන් එක්දහස් දෙසීයක් ඔහු එක්ක බැස්සා. ${listed(['චන්ද', ...friends.map(f => f.si)], 'si')} ගියේ ඔහු ළඟින්ම.`,
      `Twelve hundred men came down from Mount Kasa with him. ${listed(['Canda', ...friends.map(f => f.en)], 'en')} walked at his side.`)
    : t('කාස කන්දෙන් එක්දහස් දෙසීයක් ඔහු එක්ක බැස්සා. ඔහු කලින් දැනගෙන හිටියේ චන්දව විතරයි.',
      'Twelve hundred men came down from Mount Kasa with him. Canda was the only one whom he had known before.'),
  t('අවුරුදු හතරක් ඔවුන් කන්දෙන් කන්දට ගියා. කුමාරවරුන්ගේ හේවායෝ ඔවුන්ව හැම තැනම හෙව්වා.',
    'For four years they moved from mountain to mountain. The soldiers of the princes looked for them everywhere.'),
  t('දැන් ඔහුට වයස විස්සයි. මේ අවුරුද්දේ වැස්ස මදි වුණා. බෙදාගන්න වී කාටවත් තිබුණේ නෑ. ඔහුගේ මිනිස්සු දවස් තුනක් කාලා නෑ.',
    'Now he is twenty. This year there was too little rain, and nobody had rice to share. His men have not eaten for three days.'),
  t('ඊළඟ කන්දට එහා පැත්තේ ලොකු අස්වැන්නක් කපනවා. ඒ කුඹුරු ගිරිකණ්ඩසිවගේ: ඔහුගේ මාමා කෙනෙක්, ඒ වගේම ඔහුව මරන්න හොයන කෙනෙක්.',
    'Behind the next hill somebody is bringing in a great harvest. The fields belong to Girikandasiva: his uncle, and one of those who want him dead.'),
]
