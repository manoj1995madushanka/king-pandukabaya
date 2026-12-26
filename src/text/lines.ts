/** Everything people say. Sinhala first, then English. A native speaker must review the Sinhala. */
export type Language = 'si' | 'en'
export type Speaker = 'father' | 'aba' | 'sena' | 'sumana' | 'deva' | 'vela' | 'nanda' | 'captain' | 'light'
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
}

const line = (speaker: Speaker, si: string, en: string): Line => ({ speaker, si, en })

export const lines = {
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

export type LineId = keyof typeof lines
