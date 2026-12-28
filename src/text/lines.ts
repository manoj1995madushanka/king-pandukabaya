/** Everything people say. Sinhala first, then English. A native speaker must review the Sinhala. */
import type { ChapterId } from '../sim/chapter'

export type Language = 'si' | 'en'
export type Speaker = 'father' | 'aba' | 'sena' | 'sumana' | 'deva' | 'vela' | 'nanda' | 'captain' | 'light' | 'datta' | 'sona' | 'mitta'
export interface Line { speaker: Speaker; si: string; en: string }

export const speakers: Record<Speaker, Record<Language, string>> = {
  father: { si: 'තාත්තා', en: 'Father' },
  aba: { si: 'අබා', en: 'Aba' },
  sena: { si: 'සේන', en: 'Sena' },
  sumana: { si: 'සුමන', en: 'Sumana' },
  deva: { si: 'දේව', en: 'Deva' },
  vela: { si: 'වේල', en: 'Vela' },
  nanda: { si: 'නන්ද', en: 'Nanda' },
  captain: { si: 'සෙන්පතියා', en: 'Captain' },
  light: { si: 'එළිය', en: 'The light' },
  datta: { si: 'දත්ත', en: 'Datta' },
  sona: { si: 'සෝන', en: 'Sona' },
  mitta: { si: 'මිත්ත', en: 'Mitta' },
}

const line = (speaker: Speaker, si: string, en: string): Line => ({ speaker, si, en })

const pond = {
  'father.goodbye': line('father', 'ගිහින් නාගෙන එන්න, අබා. හැබැයි ඉර බහින්න කලින් ගෙදර එන්න ඕන.', 'Go and swim, Aba. But be home before the sun goes down.'),
  'aba.pond': line('aba', 'සුමනලා දැනටමත් පොකුණේ ඇති.', 'Sumana and the others must be at the pond already.'),
  'sumana.cloth': line('sumana', 'අබා! නුඹේ සළුව ගල උඩින් තියන්න. නැත්නම් තෙමෙයි.', 'Aba! Put your cloth on the stone, or it will get wet.'),
  'sumana.dare': line('sumana', 'පතුලේ නෙළුම් කරල් තුනක් තියෙනවා. තුනම ගොඩ ගත්තු කෙනෙක් තවම නෑ!', 'Three lotus pods lie at the bottom. Nobody has ever brought up all three!'),
  'sumana.one': line('sumana', 'එකයි! ඊළඟ එක තව යට.', 'One! The next one is deeper.'),
  'vela.two': line('vela', 'දෙකයි! අබා මාළුවෙක් වගේ!', 'Two! Aba swims like a fish!'),
  'aba.lights': line('aba', 'අර මොනවද? වතුර යට එළි දෙකක්...', 'What are those? Two lights, under the water...'),
  'aba.opening': line('aba', 'පරණ කුඹුක් ගහේ හිලක්. වතුර යට.', 'There is a hole in the old kumbuk tree. Under the water.'),
  'aba.hollow': line('aba', 'ගහ ඇතුළ හිස්. හුස්ම ගන්නත් පුළුවන්. මෙතන ඉන්න කෙනෙක්ව කාටවත් හොයාගන්න බෑ.', 'It is hollow. There is air in here. Nobody could ever find me.'),
  'sena.men': line('sena', 'අබා! කඩු අරගත්තු මිනිස්සු පාරේ එනවා! පොකුණේ නාන ළමයි ගැන අහනවා!', 'Aba! Men with swords are on the road! They are asking about the boys at the pond!'),
  'sena.cloth': line('sena', 'අනිත් අයට කියන්න! නුඹේ සළුවත් ගන්න. එතකොට නුඹ මෙහේ හිටියා කියලා දන්නේ නෑ!', 'Warn the others! And take your cloth, so they never know you were here!'),
  'light.hurry': line('light', 'උන් ළං වෙලා. ගහ ළඟට යන්න.', 'They are close. Go to the tree.'),
  'sumana.run': line('sumana', 'කඩුද? මම දුවනවා!', 'Swords? I am running!'),
  'deva.run': line('deva', 'මාත් එක්ක එන්න, අබා! ...එහෙනම් හොඳට හැංගෙන්න.', 'Come with me, Aba! ...Then hide well.'),
  'vela.run': line('vela', 'මම කැලේට දුවනවා. පරිස්සමෙන්!', 'I will run to the forest. Be careful!'),
  'nanda.run': line('nanda', 'මේක මට අමතක වෙන්නේ නෑ, අබා.', 'I will not forget this, Aba.'),
  'aba.cloth': line('aba', 'දැන් මගේ කිසිම දෙයක් මෙතන නෑ.', 'Now nothing of mine is left here.'),
  'captain.there': line('captain', 'අන්න! කොල්ලෙක්!', 'There! A boy!'),
  'captain.count': line('captain', 'සළු ගණන් කරපන්. සළුවකට එක කොල්ලයි.', 'Count the cloths. One cloth, one boy.'),
  'captain.mismatch': line('captain', 'සළුවක් වැඩියි. තව එකෙක් වතුරේ ඉන්නවා. හැමතැනම හොයපන්.', 'One cloth too many. Somebody is still in the water. Search everywhere.'),
  'captain.match': line('captain', 'ගණන හරි. අර පරණ ගහත් බලලා යමු.', 'The count is right. Look in that old tree, and then we go.'),
  'captain.nobody': line('captain', 'සළු නෑ. කොල්ලොත් නෑ. කවුරුහරි කියලා! අර ගහ ඇතුළ බලපන්.', 'No cloths. No boys. Somebody warned them! Look inside that tree.'),
  'captain.again': line('captain', 'මොකක්හරි සද්දයක් ඇහුණා. ආයෙත් බලපන්.', 'I heard something. Look again.'),
  'captain.report': line('captain', 'ඉවරයි. ඔක්කොම මළා කියලා කුමාරවරුන්ට කියමු.', 'It is done. We tell the princes that all of them are dead.'),
  'captain.lie': line('captain', 'කවුරුත් හම්බුණේ නෑ. එහෙම කිව්වොත් කුමාරවරු අපේ බෙලි කපයි. ඔක්කොම මළා කියමු.', 'We found nobody. Say that, and the princes will have our heads. Say that all of them are dead.'),
  'light.hide': line('light', 'හෙවණැල්ල එළිය වැහුවම වතුරට කිමිදෙන්න. හුස්ම ගන්න එපා.', 'When a shadow covers the light, go under. Do not breathe.'),
  'light.again': line('light', 'ආයෙත් උත්සාහ කරන්න, දරුවෝ. අපි නුඹ ළඟ ඉන්නවා.', 'Try again, child. We are beside you.'),
  'aba.quiet': line('aba', 'හරිම නිහඬයි.', 'It is so quiet.'),
} satisfies Record<string, Line>

const herdsmen = {
  'father.promise': line('father', 'අබා, පොරොන්දු වෙන්න. නුඹව හොයනවා කියලා කාටවත් කියන්න එපා. සේනටවත්.', 'Promise me, Aba. Tell nobody that you are hunted. Not even Sena.'),
  'aba.promise': line('aba', 'පොරොන්දුයි, තාත්තේ. කාටවත් කියන්නේ නෑ.', 'I promise, Father. I will tell nobody.'),
  'father.field': line('father', 'හොඳයි. මම කුඹුරට යනවා. නුඹ හරක් ටික කඳවුරට එක්කගෙන යන්න.', 'Good. I am going to the rice field. You take the cattle to the camp.'),
  'aba.flute': line('aba', 'අර දත්ත සීයාගේ බටනලාව.', 'That is old Datta, playing his flute.'),
  'sona.low': line('sona', 'ෂ්... ළඟම මුවෙක් ඉන්නවා. පහත් වෙලා හෙමින් එන්න.', 'Hush... There is a deer close by. Bend down and come slowly.'),
  'datta.brother': line('datta', 'මගේ අයියත් එඬේරෙක්, පුතේ. රහසක් රැක්ක නිසා උන් ඔහුව මැරුවා.', 'My brother was a herdsman too, son. They killed him because he kept a secret.'),
  'mitta.wedding': line('mitta', 'ලබන මාසේ මගේ මඟුල! ලොකු මුවෙක් අල්ලන්න, අබා!', 'I marry next month! Catch us a big one, Aba!'),

  'sona.track': line('sona', 'මේ කුර සලකුණ බලන්න. මුවෙක්. කොහේටද ගියේ?', 'Look at this track. A deer. Which way did it go?'),
  'aba.track1': line('aba', 'කුරයේ තුඩු යන පැත්ත පෙන්නනවා. ඒ පැත්තට ගිහින්.', 'The points of the hoof show the way. It went over there.'),
  'aba.track2': line('aba', 'සලකුණු ළඟ ළඟ. හෙමින් ඇවිදලා.', 'The tracks are close together. It was walking slowly.'),
  'aba.track3': line('aba', 'එක කකුලක් බර තියලා නෑ. කොර ගහනවා.', 'One foot hardly touched the ground. It is limping.'),
  'aba.track4': line('aba', 'තණකොළ තවම නැමිලා. දැන් ටිකකට කලින් ගිහින්.', 'The grass is still bent. It passed only a moment ago.'),
  'aba.track5': line('aba', 'මෙතන කාලා. කොළවල කටු තවම තෙතයි.', 'It stopped to eat here. The torn leaves are still wet.'),
  'aba.track6': line('aba', 'හරිම අලුත්. ළඟම ඉන්නවා. දැන් පහත් වෙන්න ඕන.', 'This one is fresh. It is very close. Now I must stay low.'),
  'sona.head': line('sona', 'ඔළුව උස්සනකොට නවතින්න. කනකොට විතරක් යන්න.', 'When it lifts its head, stop. Move only while it eats.'),
  'aba.fled': line('aba', 'බය වුණා! ආයෙත් සලකුණු හොයන්න ඕන.', 'I scared it! I must find its tracks again.'),
  'aba.trackRan': line('aba', 'මෙතනින් දුවලා. සලකුණු ඈතින් ඈත.', 'It ran here. The tracks are far apart.'),
  'aba.trackStopped': line('aba', 'මෙතන නැවතිලා, කන් දීගෙන ඉඳලා.', 'Here it stopped and listened.'),
  'aba.trackCalm': line('aba', 'ආයෙත් හෙමින් ඇවිදලා. ළඟ ඇති.', 'It is walking again. It must be near.'),
  'sona.mine': line('sona', 'මගේ පැත්තට එනවා! ශාබාෂ්, අබා!', 'It is coming my way! Well done, Aba!'),
  'aba.thorn': line('aba', 'ආ! කටුවක්... කකුල රිදෙනවා.', 'Ah! A thorn... My foot hurts.'),

  'datta.fire': line('datta', 'පුතේ, අපේ ගින්දර නිවිලා. ගෙදර ගිහින් ගින්දර ටිකක් ගේන්න. අපි මස් පුච්චමු.', 'Our fire has gone out, son. Go home and fetch some, and we will roast the meat.'),
  'aba.prints': line('aba', 'අඩි සලකුණු. මිනිස්සු දහයකට වඩා. මේ ගමේ අය නෙමෙයි.', 'Footprints. More than ten men. They are not from our village.'),
  'aba.dogTrack': line('aba', 'මේක කළුගේ නෙමෙයි. මීට වඩා ගොඩක් ලොකු බල්ලෙක්.', 'This is not Kalu. This dog is much bigger.'),
  'aba.ashes': line('aba', 'ගින්දර නිවිලා. ඒත් අළු යට තාම උණුසුම්. කවුද මෙතන හිටියේ?', 'The fire is out, but the ash is still warm underneath. Who was here?'),
  'sumana.strangers': line('sumana', 'අබා! පාන්දර නාඳුනන මිනිස්සු ආවා. එඬේරුන්ගේ කඳවුර කොහෙද කියලා ඇහුවා.', 'Aba! Strangers came at dawn. They asked where the herdsmen camp.'),
  'deva.strangers': line('deva', 'අබා! පාන්දර නාඳුනන මිනිස්සු ආවා. එඬේරුන්ගේ කඳවුර කොහෙද කියලා ඇහුවා.', 'Aba! Strangers came at dawn. They asked where the herdsmen camp.'),
  'vela.strangers': line('vela', 'අබා! පාන්දර නාඳුනන මිනිස්සු ආවා. එඬේරුන්ගේ කඳවුර කොහෙද කියලා ඇහුවා.', 'Aba! Strangers came at dawn. They asked where the herdsmen camp.'),
  'nanda.strangers': line('nanda', 'අබා! පාන්දර නාඳුනන මිනිස්සු එඬේරුන්ගේ කඳවුර හොයාගෙන ආවා. මට පොකුණ අමතක වෙලා නෑ.', 'Aba! At dawn strangers asked where the herdsmen camp. I have not forgotten the pond.'),

  'sena.offer': line('sena', 'නුඹ කොර ගහනවා නේද? මම ගින්දර අරගෙන යන්නම්.', 'You are limping, Aba. Let me take the fire.'),
  'sena.all': line('sena', 'එච්චරද?', 'Is that all?'),
  'aba.feet': line('aba', 'මගේ කකුල් රිදෙනවා. ගින්දර අරගෙන යන්න. නුඹටත් මස් කෑල්ලක් ලැබෙයි.', 'My feet are sore. Take the fire, and you will get some of the roast too.'),
  'aba.uneasy': line('aba', 'අද මොකක්හරි වැරදියි. උන් මාව හොයාගෙන ඇවිත් වගේ.', 'Something is wrong today. I think they have come for me.'),
  'aba.tracks': line('aba', 'නාඳුනන සලකුණු දැක්කා. උන් මාව හොයාගෙන ඇවිත්. තණකොළ අස්සෙන් යන්න.', 'I saw strange tracks. They have come for me. Keep to the grass.'),
  'aba.everything': line('aba', 'බල්ලො එක්ක මිනිස්සු ඇවිත්. උන්ට ඕන මාව. පැලුණු ගල ළඟ මම එනකම් ඉන්න.', 'Men with dogs are here, and it is me they want. Wait for me at the split rock.'),
  'sena.feet': line('sena', 'එහෙනම් ඉඳගෙන ඉන්න. මස් පිච්චෙන්න කලින් මම එනවා!', 'Then sit down and rest. I will be back before the meat is done!'),
  'sena.uneasy': line('sena', 'නුඹව? ...හොඳයි. මම කන් දීගෙන යන්නම්.', 'For you? ...All right. I will keep my ears open.'),
  'sena.tracks': line('sena', 'එහෙනම් මම තණකොළ අස්සෙන් හෙමින් යනවා.', 'Then I will go slowly, through the grass.'),
  'sena.everything': line('sena', 'පැලුණු ගල ළඟ. ඒත් කවුරුහරි එඬේරුන්ට කියන්න ඕන, අබා. පොකුණේ දවසේ වගේ.', 'At the split rock. But somebody has to warn the herdsmen, Aba. Like that day at the pond.'),

  'aba.dogs': line('aba', 'බල්ලො! ඒ කළු නෙමෙයි... සේන!', 'Dogs! That is not Kalu... Sena!'),
  'light.line': line('light', 'මිනිස්සු තුන්දෙනෙක් ඉස්සරහින් යනවා. තණකොළ අස්සෙන්, පහත් වෙලා, වටේ යන්න.', 'Three men are walking ahead of you. Go round them, low, through the grass.'),
  'light.ring': line('light', 'නවතින්න! උන් කඳවුර වටකරලා.', 'Stop! They stand all round the camp.'),
  'captain.who': line('captain', 'කවුද ඒ?', 'Who is there?'),
  'captain.dog': line('captain', 'බල්ලට මොකක්හරි ගඳක් ඇවිත්.', 'The dog smells something.'),
  'sena.sore': line('sena', 'අබා? නුඹේ කකුල් රිදෙනවා කියලා නේද කිව්වේ?', 'Aba? You said your feet were sore!'),
  'sena.came': line('sena', 'අබා! නුඹ ආවා!', 'Aba! You came!'),
  'aba.late': line('aba', 'සේන... මම පරක්කු වුණා.', 'Sena... I was too late.'),

  'aba.stopped': line('aba', 'බටනලාව නැවතුණා.', 'The flute has stopped.'),
  'aba.follow': line('aba', 'ෂ්... මගේ පිටිපස්සෙන් එන්න.', 'Hush... Stay behind me.'),
  'light.back': line('light', 'උන් ආපහු එනවා. පහත් වෙලා ගෙදර යන්න.', 'They are coming back. Stay low, and go home.'),
  'light.gap': line('light', 'තණකොළ අතර එකෙක් ඇවිදිනවා. පිටුපස හැරෙනකම් ඉන්න.', 'A man walks between the patches of grass. Wait until he turns his back.'),

  'father.come': line('father', 'එන්න, පුතේ. හරක් ටික තනියම ඉන්නවා.', 'Come, son. The cattle are alone.'),
  'aba.keep': line('aba', 'දත්ත සීයාගේ බටනලාව. මේක මම ළඟ තියාගන්නවා.', 'Old Datta\'s flute. I will keep it with me.'),
  'father.kalu': line('father', 'කළුට මොකුත් වෙලා නෑ. හරක් ටික ගෙදර එක්කගෙන යමු.', 'Kalu is alive. Let us take the cattle home.'),
  'father.leave': line('father', 'සේන අද රෑම යන්න ඕන. සේන මළා කියලා උන් හිතන්න ඕන.', 'Sena must leave tonight. They must believe that he is dead.'),
  'father.knows': line('father', 'කියන්න ඕන නෑ, පුතේ. සේන ගැන මම දන්නවා.', 'You do not have to say it, son. I know about Sena.'),
} satisfies Record<string, Line>

export const lines = { ...pond, ...herdsmen }
/** The lines that were written for each chapter. */
export const chapterLines: Record<ChapterId, readonly Line[]> = { pond: Object.values(pond), herdsmen: Object.values(herdsmen) }

export type LineId = keyof typeof lines
