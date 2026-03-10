import { useState, useRef, useEffect, useCallback } from "react";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const THEME = {
  bg:"#e8f4fd",bgDark:"#cce8f8",sky:"#4db8e8",
  orange:"#f97316",yellow:"#eab308",green:"#22c55e",
  text:"#1a3a4a",textSub:"#5a8a9f",border:"#b8ddf0",
};

const BASE_RULES = `
IMPORTANT:
- Be GENEROUS: accept alternate spellings, abbreviations, regional variants, subtitle omissions.
- Accept singular and plural. Ignore case.
- If even slightly unsure, lean toward {"valid":true}.
- Only {"valid":false} when CLEARLY wrong.
- Respond ONLY raw JSON: {"valid":true,"score":N} or {"valid":false,"score":0}
- score is integer 10–100 judging rarity/creativity of the answer:
  10-20: extremely common (first thing anyone writes)
  21-40: common
  41-60: moderately uncommon
  61-80: quite rare
  81-100: very obscure, almost nobody would write this
`;

// Full DLC list for DJMAX prompt
const DJMAX_DLC_LIST = `RESPECT, RESPECT V, PORTABLE 1, PORTABLE 2, EMOTIONAL SENSE, V EXTENSION, V EXTENSION 2, V EXTENSION 3, V EXTENSION 4, V EXTENSION 5, GROOVE COASTER, TRILOGY, GUILTY GEAR, BLACK SQUARE, CLAZZIQUAI EDITION, CYTUS, DEEMO, TECHNIKA 1, TECHNIKA 2, TECHNIKA 3, TECHNIKA T&Q, CHUNITHM, GIRLS' FRONTLINE, PORTABLE 3, ESTIMATE, NEXON, MUSE DASH, EZ2ON, CLEAR PASS, MAPLESTORY, FALCOM, V LIBERTY, V LIBERTY 2, V LIBERTY 3, V LIBERTY 4, TEKKEN, TRIBUTE VOL.1, TRIBUTE VOL.2, BLUE ARCHIVE, 64514 PART.1, ARCAEA`;

// Explicit known songs to help AI (especially newer/obscure ones)
const DJMAX_KNOWN = `Known songs include (but not limited to): DIE IN, Hell'o, Love.Game.Money, Vertical Eclipse, !!New Game Start!!, Back to the oldschool, Zero-Break, Bright Future, Emerge, KICK IT, Fundamental, Carrot Carrot, Rhapsody for The VEndetta, Critical Point, 3:33, Revenger, Heliocentrism, Re-Rule, RUN & RUN, Trembling Moods, The Castle of Báthory, ALTER/ƏgØ, HEAVENLY STRIKE, MIRINAE (DJMAX Edit), trappola bewitching, Fracture Ray, Cyaegha, Grievous Lady, Lost Desire, Malicious Mischance, Pharm of Charm, Far Away Light, #1f1e33, 1! 2! 3! 4! Streaming rn CHU!, PUPA (xi Remix), Diomedes, O'men, Rise Up, B!G-BANG CHALLENGE, ELIXIR, Violent, thinking!, Krush, BlueWhite, Kamui, Polyphonic, Gregorius Symphony, Oxygen Destroyer, Unwelcome School, SINister Evolution, Bring The Techno, Insane Drift, alliance, Basement, Cocked Pistol, Eternal Damnation, Licrom, Odysseus, Entrance, Garakuta Doll Play, Ikazuchi, ouroboros, Ventilator, We're All Gonna Die, Daylight, Airlock, ANALYS, Bamboo on Bamboo, Fermion, Kensei, Mulch, Rage Of Demon, Super lovely, Brain Storm, Beyond Yourself, KILLER BEE, Mind Control, Plasma Sphere, Rhythm In My Head, Trrricksters!!, Astro Fight, Aurora Borealis, Away, Beat U Down, Extreme Z4, Good Night Bad Luck, Heart of Witch, Metagalactic, NB RANGERS, Nevermind, Nihilism, v o l d e n u i t, Enter The Universe, In my Dream, Airwave, Catch Me, Black MInD, Marry me Nightmare, Cthugha, Lights of Muse, D2, Over Me, Won't Back Down, HAMSIN, Gone Astray, Nightmare, LIMBO, PUPA, Zeroize, Diomedes Extended Mix, DUKA Special Edit`;

const TOPIC_PROMPTS = {
  animal:`You are an animal name validator. Must start with given letter, real animal (any species). Accept scientific, colloquial, regional names.${BASE_RULES}`,
  plant:`You are a plant name validator. Must start with given letter, real plant. Accept scientific and common names.${BASE_RULES}`,
  food:`You are a food/drink validator. Must start with given letter, real food, dish, or beverage from any cuisine.${BASE_RULES}`,
  country:`You are a country name validator. Must start with given letter, real sovereign country. Accept official, short, common English names.${BASE_RULES}`,
  city:`You are a city name validator. Must start with given letter, real city anywhere in world. Accept transliterations.${BASE_RULES}`,
  sport:`You are a sports name validator. Must start with given letter, real sport or athletic discipline recognised internationally.${BASE_RULES}`,
  game:`You are a video game title expert. Must start with given letter, real commercially released video game. Accept series shorthand and subtitle omissions.${BASE_RULES}`,
  movie:`You are a movie title validator. Must start with given letter, real theatrically released film. Accept shortened titles.${BASE_RULES}`,
  brand:`You are a brand/company name validator. Must start with given letter, real widely-recognised brand or company.${BASE_RULES}`,
  music_artist:`You are a music artist validator. Must start with given letter, real musical artist, band, or group.${BASE_RULES}`,
};

// ── Per-letter champion index for fast AI reference ──
const LOL_CHAMPIONS = {
  A:"Aatrox, Ahri, Akali, Akshan, Alistar, Amumu, Anivia, Annie, Aphelios, Ashe, Aurelion Sol, Azir",
  B:"Bard, Bel'Veth, Blitzcrank, Brand, Braum, Briar",
  C:"Caitlyn, Camille, Cassiopeia, Cho'Gath, Corki",
  D:"Darius, Diana, Dr. Mundo, Draven",
  E:"Ekko, Elise, Evelynn, Ezreal",
  F:"Fiddlesticks, Fiora, Fizz",
  G:"Galio, Gangplank, Garen, Gnar, Gragas, Graves, Gwen",
  H:"Hecarim, Heimerdinger, Hwei",
  I:"Illaoi, Irelia, Ivern",
  J:"Janna, Jarvan IV, Jax, Jayce, Jhin, Jinx",
  K:"Kai'Sa, Kalista, Karma, Karthus, Kassadin, Katarina, Kayle, Kayn, Kennen, Kha'Zix, Kindred, Kled, Kog'Maw, K'Sante",
  L:"LeBlanc, Lee Sin, Leona, Lillia, Lissandra, Lucian, Lulu, Lux",
  M:"Malphite, Malzahar, Maokai, Master Yi, Mel, Miss Fortune, Mordekaiser, Morgana",
  N:"Nami, Nasus, Nautilus, Neeko, Nidalee, Nilah, Nocturne, Nunu & Willump",
  O:"Olaf, Orianna, Ornn",
  P:"Pantheon, Poppy, Pyke",
  Q:"Quinn, Qiyana",
  R:"Rammus, Rek'Sai, Rell, Renata Glasc, Renekton, Rengar, Riven, Rumble, Ryze",
  S:"Samira, Sejuani, Senna, Seraphine, Sett, Shaco, Shen, Shyvana, Singed, Sion, Sivir, Skarner, Smolder, Sona, Soraka, Swain, Sylas, Syndra",
  T:"Tahm Kench, Taliyah, Talon, Taric, Teemo, Thresh, Tristana, Trundle, Tryndamere, Twisted Fate, Twitch",
  U:"Udyr, Urgot",
  V:"Varus, Vayne, Veigar, Vel'Koz, Vex, Vi, Viego, Viktor, Vladimir, Volibear",
  W:"Warwick, Wukong",
  X:"Xayah, Xerath, Xin Zhao",
  Y:"Yasuo, Yone, Yorick, Yunara",
  Z:"Zaahen, Zac, Zed, Zeri, Ziggs, Zilean, Zoe, Zyra",
};

// ── EZ2ON known songs by category ──
const EZ2ON_KNOWN = `
Base game songs (1st~7th, 2008, 2013, 2021, 2024 originals) include: Stay, KAMUI, Envy Mask, Minus 1, The Rhythm, Sudden Death, Nihilism, Space of Soul, Lucid, Air, Legend of Moonlight, Ztar warZ, Firmament Star, Move That Body, Oblivion, Airborn, Dement, Aquaris, Be My Love, Catch The Flow, Dreaming of You, Electronic World, Fantasy, Get Up, Hyper Active, I Love You, Jump, Keep On Moving, Lucid, Moonlight, Night Flight, Over The Rainbow, Party Rock, Quick Silver, Running, Space Out, Techno-Rave, Under The Sky, Victory, Water Lily, Xeus, Yellow, Zero.
DLC packs: TIME TRAVELER, CODENAME VIOLET, PRESTIGE PASS, O2JAM COLLABORATION, GROOVE COASTER COLLABORATION, ENDLESS CIRCULATION (EC), FORTRESS COLLABORATION, DJMAX COLLABORATION, HARDCORE TANO*C MUSIC PACK, EVOLVE, AZURE EXPRESSION, Lucent Soirée.
Notable DLC songs: ULTIMATUM, LIMBO, R.F.C. II, Starseeker, Brain Stretch, Out of Sync, Tailseeker, A Site De La Rue, Last Flight, ozma, Brain Power, PUPA, MilK, The Formula, Visual Dream, Bless Your Breath, Dement -After Legend-, Oblivion, D-Elimination, Beautiful Day, Hard Beat, Night Rider, Core Effect, Obsession, Disco Wonderland, Sudden Death, Hyper Active, Xeus, Firmament Star, Catch The Flow, Zero G, Quick Silver, Airborn, Aquaris, Dreaming of You, Electronic World, Fantasy, Get Up, Running, Space Out, Techno-Rave, Under The Sky, Victory, Water Lily, Yellow.
`;

const CUSTOM_TOPIC_PROMPTS = {
  djmax:`You are a DJMAX RESPECT V song title expert with COMPLETE knowledge of all songs across every DLC: ${DJMAX_DLC_LIST}. ${DJMAX_KNOWN}. Answer must start with given letter and be a real song in DJMAX RESPECT V base game or ANY DLC. Be VERY generous — accept slight spelling, partial titles, subtitle omissions. When in doubt, mark valid.${BASE_RULES}`,

  lol:`You are a League of Legends champion expert. As of 2025-2026 there are 172 champions. Here is the COMPLETE champion list by first letter for reference:
${Object.entries(LOL_CHAMPIONS).map(([k,v])=>`${k}: ${v}`).join('\n')}
Also included but not starting with above: Nunu & Willump (N), Master Yi (M), Jarvan IV (J), Twisted Fate (T), Xin Zhao (X), Miss Fortune (M), Dr. Mundo (D), Aurelion Sol (A), LeBlanc (L), Lee Sin (L), Kog'Maw (K), Vel'Koz (V), Kha'Zix (K), Bel'Veth (B), Rek'Sai (R), Kai'Sa (K), Cho'Gath (C), Renata Glasc (R), Nunu (N).
Answer must start with the given letter and be a real LoL champion name. Accept common abbreviations and nicknames: Blitz=Blitzcrank, Yi=Master Yi, TF=Twisted Fate, Mundo=Dr. Mundo, J4=Jarvan IV, Sol=Aurelion Sol.${BASE_RULES}`,

  ez2on:`You are an EZ2ON REBOOT : R song title expert with knowledge of all 575+ songs (268 base + 307 DLC as of 2026). ${EZ2ON_KNOWN}
Answer must start with the given letter and be a real song in EZ2ON REBOOT : R (base game OR any DLC). Accept slight spelling variations, subtitle omissions, and partial titles. When in doubt, mark valid.${BASE_RULES}`,
};

const BUILTIN_TOPICS = [
  {id:"animal",       icon:"🐾",label:"동물",          color:THEME.green,  desc:"동물의 영문 이름을 입력하세요"},
  {id:"plant",        icon:"🌿",label:"식물",          color:"#16a34a",    desc:"식물의 영문 이름을 입력하세요"},
  {id:"food",         icon:"🍜",label:"음식",          color:THEME.orange, desc:"음식 또는 음료의 영문 이름을 입력하세요"},
  {id:"country",      icon:"🌍",label:"국가",          color:THEME.yellow, desc:"세계의 국가명을 영문으로 입력하세요"},
  {id:"city",         icon:"🏙️",label:"도시",          color:"#0ea5e9",    desc:"세계의 도시명을 영문으로 입력하세요"},
  {id:"sport",        icon:"⚽",label:"스포츠",        color:"#f43f5e",    desc:"스포츠 종목의 영문 이름을 입력하세요"},
  {id:"game",         icon:"🎮",label:"게임 이름",      color:"#6366f1",    desc:"비디오 게임 타이틀을 영문으로 입력하세요"},
  {id:"movie",        icon:"🎬",label:"영화 제목",      color:"#c084fc",    desc:"영화 제목을 영문으로 입력하세요"},
  {id:"brand",        icon:"🏷️",label:"브랜드/기업",   color:"#14b8a6",    desc:"브랜드 또는 기업 이름을 입력하세요"},
  {id:"music_artist", icon:"🎤",label:"음악 아티스트",  color:"#f59e0b",    desc:"가수 또는 밴드 이름을 영문으로 입력하세요"},
];

const PRESET_CUSTOM_TOPICS = [
  {id:"djmax", icon:"🎵",label:"DJMAX RESPECT V",  color:"#8b5cf6",desc:"DJMAX RESPECT V 수록곡을 영문으로 입력하세요",customPrompt:CUSTOM_TOPIC_PROMPTS.djmax,isCustom:true,isPreset:true},
  {id:"lol",   icon:"⚔️",label:"LoL 챔피언",       color:"#c2853a",desc:"리그 오브 레전드 챔피언 이름을 입력하세요",customPrompt:CUSTOM_TOPIC_PROMPTS.lol,isCustom:true,isPreset:true},
  {id:"ez2on", icon:"🎧",label:"EZ2ON REBOOT : R", color:"#ec4899",desc:"EZ2ON REBOOT : R 수록곡을 영문으로 입력하세요",customPrompt:CUSTOM_TOPIC_PROMPTS.ez2on,isCustom:true,isPreset:true},
];

function buildPrompt(topicId, customPrompt) {
  return customPrompt || TOPIC_PROMPTS[topicId] ||
    `You are a general knowledge validator. Answer must start with given letter and be valid for topic.${BASE_RULES}`;
}

async function checkAnswer(letter, word, prompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:80,system:prompt,
      messages:[{role:"user",content:`Letter: ${letter}, Answer: ${word}`}]}),
  });
  const data = await res.json();
  const text = data.content?.map(b=>b.text||"").join("")||"";
  try{
    const p=JSON.parse(text.replace(/```json|```/g,"").trim());
    return {valid:p.valid===true, score:p.valid?Math.min(100,Math.max(10,parseInt(p.score)||50)):0};
  }catch{return {valid:false,score:0};}
}

async function loadSharedTopics(){
  try{const r=await window.storage.list("shared_topic:");if(!r?.keys?.length)return[];const t=[];for(const k of r.keys){try{const d=await window.storage.get(k,true);if(d)t.push(JSON.parse(d.value));}catch{}}return t;}catch{return[];}
}
async function saveSharedTopic(t){try{await window.storage.set(`shared_topic:${t.id}`,JSON.stringify(t),true);return true;}catch{return false;}}
async function deleteSharedTopic(id){try{await window.storage.delete(`shared_topic:${id}`,true);return true;}catch{return false;}}

const S={IDLE:"idle",LOADING:"loading",CORRECT:"correct",WRONG:"wrong"};

const scoreColor=p=>p>=81?"#15803d":p>=61?THEME.green:p>=41?THEME.yellow:p>=21?THEME.orange:"#ef4444";
const scoreLabel=p=>p>=81?"🌟 초희귀":p>=61?"✨ 희귀":p>=41?"👍 보통":p>=21?"😐 흔함":"💤 매우 흔함";
const scoreGrade=p=>p>=81?"S":p>=61?"A":p>=41?"B":p>=21?"C":"D";

// ═══════════════════════════════════════════════════════
// RESULT SCREEN
// ═══════════════════════════════════════════════════════
function ResultScreen({topic, inputs, scores, totalScore, onReset, onBack}) {
  const resultRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const maxPossible = 26 * 100;
  const pct = Math.round((totalScore / maxPossible) * 100);
  const grade = totalScore >= 2200 ? "S+" : totalScore >= 1800 ? "S" : totalScore >= 1400 ? "A" : totalScore >= 1000 ? "B" : totalScore >= 600 ? "C" : "D";
  const gradeColor = grade.startsWith("S") ? "#15803d" : grade==="A" ? THEME.green : grade==="B" ? THEME.yellow : grade==="C" ? THEME.orange : "#ef4444";

  const handleShare = () => {
    const lines = ALPHABET.map(l=>`${l}: ${inputs[l]} (${scores[l]}pt)`).join("\n");
    const text = `🔤 ABC 알파벳 퀴즈 - ${topic.label}\n총점: ${totalScore}pt (${grade}등급)\n\n${lines}`;
    if(navigator.share){
      navigator.share({title:"ABC 알파벳 퀴즈 결과", text}).catch(()=>{});
    } else {
      navigator.clipboard.writeText(text).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);});
    }
  };

  const handleCapture = () => {
    // generate a simple downloadable text result
    const lines = ALPHABET.map(l=>`${l}: ${inputs[l]} (${scores[l]}pt)`).join("\n");
    const content = `ABC 알파벳 퀴즈 결과\n주제: ${topic.label}\n총점: ${totalScore}pt / ${maxPossible}pt (${pct}%)\n등급: ${grade}\n\n${lines}`;
    const blob = new Blob([content],{type:"text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href=url; a.download=`퀴즈결과_${topic.label}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return(
    <div style={{minHeight:"100vh",background:THEME.bg,fontFamily:"'Inter',sans-serif",padding:"32px 16px"}}>
      <div style={{maxWidth:720,margin:"0 auto"}} ref={resultRef}>
        {/* 점수 헤더 */}
        <div style={{textAlign:"center",padding:"36px 24px 28px",background:"#fff",borderRadius:24,boxShadow:"0 4px 24px rgba(77,184,232,0.12)",border:`2px solid ${THEME.border}`,marginBottom:20}}>
          <div style={{fontSize:40,marginBottom:8}}>{topic.icon}</div>
          <div style={{fontSize:14,color:THEME.textSub,fontWeight:600,marginBottom:4}}>{topic.label}</div>
          <div style={{fontSize:72,fontWeight:900,color:gradeColor,lineHeight:1,marginBottom:4}}>{grade}</div>
          <div style={{fontSize:42,fontWeight:900,color:THEME.text,lineHeight:1}}>{totalScore}<span style={{fontSize:18,color:THEME.textSub,fontWeight:500}}> pt</span></div>
          <div style={{fontSize:13,color:THEME.textSub,marginTop:6}}>{maxPossible}점 만점 중 {pct}%</div>
          {/* 점수 바 */}
          <div style={{background:THEME.bgDark,borderRadius:999,height:10,margin:"16px auto 0",maxWidth:360}}>
            <div style={{height:10,borderRadius:999,width:`${pct}%`,background:`linear-gradient(90deg,${gradeColor},${gradeColor}99)`,transition:"width 1s ease"}}/>
          </div>
        </div>

        {/* 알파벳별 결과 */}
        <div style={{background:"#fff",borderRadius:20,padding:"20px",boxShadow:"0 2px 12px rgba(77,184,232,0.08)",border:`1.5px solid ${THEME.border}`,marginBottom:16}}>
          <div style={{fontWeight:800,fontSize:14,color:THEME.text,marginBottom:14}}>📋 내 답안</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:8}}>
            {ALPHABET.map(l=>(
              <div key={l} style={{background:`${scoreColor(scores[l])}10`,border:`1.5px solid ${scoreColor(scores[l])}44`,borderRadius:10,padding:"8px 10px"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}}>
                  <span style={{fontWeight:800,fontSize:13,color:THEME.text}}>{l}</span>
                  <span style={{fontSize:11,fontWeight:800,color:scoreColor(scores[l])}}>{scores[l]}pt</span>
                </div>
                <div style={{fontSize:11,color:THEME.textSub,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{inputs[l]||"-"}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 버튼 4개 */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <button onClick={onBack} style={{background:"#fff",color:THEME.text,border:`1.5px solid ${THEME.border}`,borderRadius:14,padding:"14px",fontSize:14,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            🏠 로비로 돌아가기
          </button>
          <button onClick={onReset} style={{background:topic.color,color:"#fff",border:"none",borderRadius:14,padding:"14px",fontSize:14,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            🔄 처음부터 다시하기
          </button>
          <button onClick={handleCapture} style={{background:`linear-gradient(135deg,${THEME.sky},#38bdf8)`,color:"#fff",border:"none",borderRadius:14,padding:"14px",fontSize:14,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            💾 결과 저장하기
          </button>
          <button onClick={handleShare} style={{background:`linear-gradient(135deg,${THEME.orange},${THEME.yellow})`,color:"#fff",border:"none",borderRadius:14,padding:"14px",fontSize:14,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            {copied?"✅ 복사됨!":"📤 결과 공유하기"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// QUIZ SCREEN
// ═══════════════════════════════════════════════════════
function QuizScreen({topic, onBack}) {
  const [inputs,setInputs]     = useState(()=>Object.fromEntries(ALPHABET.map(l=>[l,""])));
  const [statuses,setStatuses] = useState(()=>Object.fromEntries(ALPHABET.map(l=>[l,S.IDLE])));
  const [scores,setScores]     = useState(()=>Object.fromEntries(ALPHABET.map(l=>[l,0])));
  const [showResult,setShowResult] = useState(false);
  const inputRefs = useRef({});
  const prompt  = buildPrompt(topic.id, topic.customPrompt);
  const correct = ALPHABET.filter(l=>statuses[l]===S.CORRECT).length;
  const totalScore = Object.values(scores).reduce((a,b)=>a+b,0);

  const handleSubmit = async(letter)=>{
    const val=inputs[letter].trim();
    if(!val||statuses[letter]===S.LOADING||statuses[letter]===S.CORRECT) return;
    setStatuses(s=>({...s,[letter]:S.LOADING}));
    const {valid:ok,score:pts}=await checkAnswer(letter,val,prompt);
    if(ok){
      setScores(s=>({...s,[letter]:pts}));
      setStatuses(s=>({...s,[letter]:S.CORRECT}));
      // check complete
      const newCorrect = ALPHABET.filter(l=>statuses[l]===S.CORRECT).length + 1;
      if(newCorrect===26) setTimeout(()=>setShowResult(true),600);
      else {
        const idx=ALPHABET.indexOf(letter);
        for(let i=idx+1;i<ALPHABET.length;i++){
          if(statuses[ALPHABET[i]]!==S.CORRECT){setTimeout(()=>inputRefs.current[ALPHABET[i]]?.focus(),80);break;}
        }
      }
    } else {
      setStatuses(s=>({...s,[letter]:S.WRONG}));
      setTimeout(()=>{setStatuses(s=>({...s,[letter]:S.IDLE}));setInputs(i=>({...i,[letter]:""}));inputRefs.current[letter]?.focus();},1200);
    }
  };

  const reset=()=>{
    setInputs(Object.fromEntries(ALPHABET.map(l=>[l,""])));
    setStatuses(Object.fromEntries(ALPHABET.map(l=>[l,S.IDLE])));
    setScores(Object.fromEntries(ALPHABET.map(l=>[l,0])));
    setShowResult(false);
  };

  if(showResult) return <ResultScreen topic={topic} inputs={inputs} scores={scores} totalScore={totalScore} onReset={reset} onBack={onBack}/>;

  return(
    <div style={{minHeight:"100vh",background:THEME.bg,fontFamily:"'Inter',sans-serif",padding:"22px 16px"}}>
      <div style={{maxWidth:820,margin:"0 auto 16px",display:"flex",alignItems:"center",gap:10}}>
        <button onClick={onBack} style={{background:"#fff",border:`1.5px solid ${THEME.border}`,borderRadius:10,padding:"7px 13px",cursor:"pointer",fontSize:13,color:THEME.textSub,fontWeight:600}}>← 로비</button>
        <div style={{flex:1,textAlign:"center"}}>
          <span style={{fontSize:17,marginRight:6}}>{topic.icon}</span>
          <span style={{fontWeight:800,fontSize:16,color:THEME.text}}>{topic.label}</span>
          <div style={{fontSize:11,color:THEME.textSub,marginTop:1}}>{topic.desc}</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <div style={{background:"#fff8e1",border:`1.5px solid ${THEME.yellow}88`,borderRadius:10,padding:"5px 12px",textAlign:"center"}}>
            <div style={{fontSize:10,color:THEME.yellow,fontWeight:700}}>SCORE</div>
            <div style={{fontSize:16,fontWeight:900,color:THEME.orange,lineHeight:1}}>{totalScore}</div>
          </div>
          <div style={{background:topic.color+"22",border:`1.5px solid ${topic.color}55`,borderRadius:10,padding:"5px 12px",textAlign:"center"}}>
            <div style={{fontSize:10,color:topic.color,fontWeight:700}}>진행</div>
            <div style={{fontSize:16,fontWeight:900,color:topic.color,lineHeight:1}}>{correct}/26</div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:820,margin:"0 auto 16px"}}>
        <div style={{background:THEME.bgDark,borderRadius:999,height:6}}>
          <div style={{height:6,borderRadius:999,width:`${(correct/26)*100}%`,background:`linear-gradient(90deg,${topic.color},${topic.color}bb)`,transition:"width 0.4s"}}/>
        </div>
      </div>

      <div style={{maxWidth:820,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:8}}>
        {ALPHABET.map(letter=>{
          const st=statuses[letter];
          const isC=st===S.CORRECT,isL=st===S.LOADING,isW=st===S.WRONG;
          const bColor=isC?THEME.green:isW?"#ef4444":isL?THEME.sky:THEME.border;
          const bg=isC?"#f0fdf4":isW?"#fff1f2":isL?"#f0f8ff":"#fff";
          return(
            <div key={letter} style={{background:bg,border:`1.5px solid ${bColor}`,borderRadius:12,padding:"10px 12px",display:"flex",alignItems:"center",gap:9,transition:"all 0.2s",boxShadow:isC?`0 2px 10px ${THEME.green}22`:"0 1px 4px rgba(0,0,0,0.04)"}}>
              <div style={{width:30,height:30,borderRadius:8,flexShrink:0,background:isC?THEME.green:isW?"#ef4444":isL?THEME.sky:THEME.bgDark,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:13,color:isC||isW||isL?"#fff":THEME.textSub,transition:"all 0.2s"}}>{letter}</div>
              {isC?(
                <div style={{flex:1,overflow:"hidden"}}>
                  <div style={{fontSize:12,color:"#16a34a",fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>✓ {inputs[letter]}</div>
                  <div style={{fontSize:10,color:scoreColor(scores[letter]),fontWeight:700,marginTop:1}}>+{scores[letter]}pt <span style={{fontWeight:400}}>{scoreLabel(scores[letter])}</span></div>
                </div>
              ):(
                <div style={{flex:1}}>
                  <input ref={el=>inputRefs.current[letter]=el} value={inputs[letter]}
                    onChange={e=>{if(!isL)setInputs(i=>({...i,[letter]:e.target.value}));}}
                    onKeyDown={e=>{if(e.key==="Enter")handleSubmit(letter);}}
                    placeholder={`${letter}...`} disabled={isL}
                    style={{width:"100%",border:"none",background:"transparent",fontSize:13,fontWeight:500,color:isW?"#ef4444":THEME.text,outline:"none",caretColor:THEME.sky,boxSizing:"border-box"}}/>
                  {isW&&<div style={{fontSize:10,color:"#ef4444",marginTop:1}}>오답입니다</div>}
                  {isL&&<div style={{fontSize:10,color:THEME.sky,marginTop:1}}>확인 중...</div>}
                </div>
              )}
              {!isC&&(
                <button onClick={()=>handleSubmit(letter)} disabled={isL||!inputs[letter].trim()} style={{background:inputs[letter].trim()&&!isL?topic.color:THEME.bgDark,color:inputs[letter].trim()&&!isL?"#fff":THEME.textSub,border:"none",borderRadius:7,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",cursor:isL||!inputs[letter].trim()?"default":"pointer",fontSize:12,flexShrink:0,transition:"all 0.15s"}}>→</button>
              )}
            </div>
          );
        })}
      </div>
      {correct>0&&(
        <div style={{textAlign:"center",marginTop:20}}>
          <button onClick={reset} style={{background:"transparent",color:THEME.textSub,border:`1px solid ${THEME.border}`,borderRadius:9,padding:"6px 16px",fontSize:12,cursor:"pointer"}}>처음부터 다시</button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// CREATE MODAL
// ═══════════════════════════════════════════════════════
function CreateModal({onClose,onSave}){
  const [label,setLabel]=useState(""); const [icon,setIcon]=useState("🧩");
  const [desc,setDesc]=useState(""); const [prompt,setPrompt]=useState("");
  const [color,setColor]=useState(THEME.orange); const [share,setShare]=useState(false);
  const [saving,setSaving]=useState(false);
  const ICONS=["🧩","🏆","🎯","🌈","🚀","⭐","🎲","🔥","💡","🎨","🏅","🌸","🦋","🍀","🌊"];
  const COLORS=[THEME.orange,THEME.yellow,THEME.green,THEME.sky,"#8b5cf6","#ec4899","#14b8a6","#f43f5e","#6366f1","#c2853a"];
  const valid=label.trim()&&desc.trim();
  const handleSave=async()=>{
    if(!valid)return; setSaving(true);
    const auto=`You are a validator for: "${label}". ${desc}. Answer must start with given letter.${BASE_RULES}`;
    const t={id:`custom_${Date.now()}`,icon,label:label.trim(),color,desc:desc.trim(),customPrompt:prompt.trim()||auto,isCustom:true,isShared:share,sharedAt:share?Date.now():null};
    if(share)await saveSharedTopic(t);
    onSave(t); setSaving(false);
  };
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.35)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100,padding:16}}>
      <div style={{background:"#fff",borderRadius:20,padding:"26px",width:"100%",maxWidth:480,boxShadow:"0 20px 60px rgba(0,0,0,0.15)",maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <h2 style={{margin:0,fontSize:17,fontWeight:800,color:THEME.text}}>✏️ 새 주제 만들기</h2>
          <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",fontSize:19,color:THEME.textSub}}>✕</button>
        </div>
        <label style={{fontSize:11,fontWeight:700,color:THEME.textSub,display:"block",marginBottom:5}}>아이콘</label>
        <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:14}}>
          {ICONS.map(ic=><button key={ic} onClick={()=>setIcon(ic)} style={{width:36,height:36,borderRadius:8,border:`2px solid ${ic===icon?THEME.sky:THEME.border}`,background:ic===icon?THEME.bgDark:"#fff",cursor:"pointer",fontSize:17}}>{ic}</button>)}
          <input value={icon} onChange={e=>setIcon(e.target.value)} maxLength={2} style={{width:36,height:36,borderRadius:8,border:`1.5px solid ${THEME.border}`,textAlign:"center",fontSize:17,outline:"none"}}/>
        </div>
        <label style={{fontSize:11,fontWeight:700,color:THEME.textSub,display:"block",marginBottom:5}}>포인트 색상</label>
        <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:16}}>
          {COLORS.map(c=><button key={c} onClick={()=>setColor(c)} style={{width:26,height:26,borderRadius:"50%",background:c,border:`3px solid ${c===color?THEME.text:"transparent"}`,cursor:"pointer"}}/>)}
        </div>
        {[{label:"주제 이름 *",val:label,set:setLabel,ph:"예: 나라의 수도",ml:false},{label:"주제 설명 *",val:desc,set:setDesc,ph:"예: 각 알파벳으로 시작하는 수도 이름",ml:false},{label:"AI 검증 프롬프트 (선택)",val:prompt,set:setPrompt,ph:"비워두면 자동 생성됩니다",ml:true}].map(f=>(
          <div key={f.label} style={{marginBottom:12}}>
            <label style={{fontSize:11,fontWeight:700,color:THEME.textSub,display:"block",marginBottom:4}}>{f.label}</label>
            {f.ml?<textarea value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.ph} rows={3} style={{width:"100%",borderRadius:10,border:`1.5px solid ${THEME.border}`,padding:"8px 11px",fontSize:13,color:THEME.text,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/>:<input value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.ph} style={{width:"100%",borderRadius:10,border:`1.5px solid ${THEME.border}`,padding:"8px 11px",fontSize:13,color:THEME.text,outline:"none",boxSizing:"border-box"}}/>}
          </div>
        ))}
        <div onClick={()=>setShare(s=>!s)} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 14px",background:share?`${THEME.sky}18`:"#f8f9fa",border:`1.5px solid ${share?THEME.sky:THEME.border}`,borderRadius:12,cursor:"pointer",marginBottom:16,transition:"all 0.2s"}}>
          <div style={{width:36,height:20,borderRadius:999,background:share?THEME.sky:THEME.bgDark,position:"relative",transition:"all 0.2s",flexShrink:0}}>
            <div style={{width:16,height:16,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:share?18:2,transition:"left 0.2s",boxShadow:"0 1px 4px rgba(0,0,0,0.2)"}}/>
          </div>
          <div><div style={{fontSize:13,fontWeight:700,color:THEME.text}}>🌐 모두와 공유하기</div><div style={{fontSize:11,color:THEME.textSub}}>다른 사용자도 이 주제를 볼 수 있어요</div></div>
        </div>
        <div style={{display:"flex",gap:9}}>
          <button onClick={onClose} style={{flex:1,background:"#fff",color:THEME.textSub,border:`1.5px solid ${THEME.border}`,borderRadius:11,padding:"10px",fontSize:14,cursor:"pointer",fontWeight:600}}>취소</button>
          <button disabled={!valid||saving} onClick={handleSave} style={{flex:2,background:valid?color:THEME.bgDark,color:valid?"#fff":THEME.textSub,border:"none",borderRadius:11,padding:"10px",fontSize:14,cursor:valid?"pointer":"default",fontWeight:700}}>{saving?"저장 중...":"+ 주제 추가"}</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// LOBBY
// ═══════════════════════════════════════════════════════
function Lobby({onSelect,onCreateTopic}){
  const [myTopics,setMyTopics]=useState(()=>{try{return JSON.parse(localStorage.getItem("myTopics")||"[]").map(t=>({...t,isCustom:true}));}catch{return[];}});
  const [sharedTopics,setSharedTopics]=useState([]);
  const [loadingShared,setLoadingShared]=useState(true);
  const [tab,setTab]=useState("builtin");

  useEffect(()=>{loadSharedTopics().then(t=>{setSharedTopics(t);setLoadingShared(false);});},[]);

  const saveMyTopics=topics=>{setMyTopics(topics);try{localStorage.setItem("myTopics",JSON.stringify(topics));}catch{}};
  const handleSave=t=>{const u=[...myTopics,t];saveMyTopics(u);if(t.isShared)setSharedTopics(s=>[...s.filter(x=>x.id!==t.id),t]);};
  const deleteMy=async id=>{const t=myTopics.find(x=>x.id===id);if(t?.isShared)await deleteSharedTopic(id);saveMyTopics(myTopics.filter(x=>x.id!==id));setSharedTopics(s=>s.filter(x=>x.id!==id));};

  const TABS=[{id:"builtin",label:"📚 기본"},{id:"preset",label:"🛠️ 개발자 추가"},{id:"mine",label:"✏️ 내 주제"},{id:"shared",label:"🌐 공유"}];

  const Card=({topic,deletable})=>(
    <div onClick={()=>onSelect(topic)}
      onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow=`0 8px 24px ${topic.color}28`;e.currentTarget.style.borderColor=topic.color+"88";}}
      onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 2px 10px rgba(77,184,232,0.07)";e.currentTarget.style.borderColor=THEME.border;}}
      style={{background:"#fff",border:`2px solid ${THEME.border}`,borderRadius:16,padding:"16px 16px 13px",cursor:"pointer",transition:"all 0.2s",boxShadow:"0 2px 10px rgba(77,184,232,0.07)",position:"relative"}}>
      {deletable&&<button onClick={e=>{e.stopPropagation();deleteMy(topic.id);}} style={{position:"absolute",top:9,right:9,background:"#fff0f0",border:"1px solid #fca5a5",borderRadius:6,width:22,height:22,fontSize:10,cursor:"pointer",color:"#ef4444",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>}
      {topic.isShared&&!deletable&&<div style={{position:"absolute",top:9,right:9,background:`${THEME.sky}22`,border:`1px solid ${THEME.sky}55`,borderRadius:6,padding:"2px 7px",fontSize:10,color:THEME.sky,fontWeight:700}}>공유됨</div>}
      <div style={{width:44,height:44,borderRadius:12,marginBottom:11,background:topic.color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:21}}>{topic.icon}</div>
      <div style={{fontWeight:800,fontSize:13,color:THEME.text,marginBottom:3}}>{topic.label}</div>
      <div style={{fontSize:11,color:THEME.textSub,lineHeight:1.5,marginBottom:10}}>{topic.desc}</div>
      <div style={{display:"flex",justifyContent:"flex-end"}}><span style={{fontSize:11,fontWeight:700,color:topic.color,background:topic.color+"15",borderRadius:6,padding:"3px 9px"}}>시작 →</span></div>
    </div>
  );

  const tabMap={builtin:BUILTIN_TOPICS,preset:PRESET_CUSTOM_TOPICS,mine:myTopics,shared:sharedTopics};
  const current=tabMap[tab]||[];

  return(
    <div style={{minHeight:"100vh",background:THEME.bg,fontFamily:"'Inter',sans-serif",padding:"36px 16px"}}>
      <div style={{textAlign:"center",maxWidth:600,margin:"0 auto 36px"}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:7,background:`linear-gradient(135deg,${THEME.sky},#38bdf8)`,borderRadius:999,padding:"5px 16px",marginBottom:16,boxShadow:`0 4px 14px ${THEME.sky}44`}}>
          <span style={{fontSize:13}}>🔤</span>
          <span style={{fontWeight:800,fontSize:12,color:"#fff",letterSpacing:1.5}}>ALPHABET QUIZ</span>
        </div>
        <h1 style={{fontSize:30,fontWeight:900,color:THEME.text,margin:"0 0 10px",lineHeight:1.2}}>A to Z <span style={{background:`linear-gradient(90deg,${THEME.orange},${THEME.yellow})`,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>알파벳 퀴즈</span></h1>
        <p style={{color:THEME.textSub,fontSize:13,margin:0,lineHeight:1.8}}>A부터 Z까지, 각 알파벳으로 시작하는 단어를 채워보세요.<br/>희귀한 답일수록 높은 점수를 받아요!</p>
      </div>

      <div style={{maxWidth:900,margin:"0 auto"}}>
        <div style={{display:"flex",gap:6,marginBottom:20,background:THEME.bgDark,borderRadius:14,padding:5}}>
          {TABS.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,padding:"9px 4px",borderRadius:10,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,transition:"all 0.2s",background:tab===t.id?"#fff":"transparent",color:tab===t.id?THEME.text:THEME.textSub,boxShadow:tab===t.id?"0 2px 8px rgba(0,0,0,0.08)":"none"}}>{t.label}</button>)}
        </div>
        {tab==="mine"&&<div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}><button onClick={onCreateTopic} style={{background:`linear-gradient(135deg,${THEME.orange},${THEME.yellow})`,color:"#fff",border:"none",borderRadius:10,padding:"8px 16px",fontSize:13,cursor:"pointer",fontWeight:700}}>+ 새 주제 만들기</button></div>}
        {tab==="shared"&&loadingShared?(
          <div style={{textAlign:"center",padding:"40px",color:THEME.textSub,fontSize:13}}>공유 주제 불러오는 중...</div>
        ):current.length===0?(
          <div onClick={tab==="mine"?onCreateTopic:undefined}
            onMouseEnter={e=>{if(tab==="mine")e.currentTarget.style.borderColor=THEME.sky;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=THEME.border;}}
            style={{border:`2px dashed ${THEME.border}`,borderRadius:16,padding:"36px",textAlign:"center",cursor:tab==="mine"?"pointer":"default",color:THEME.textSub,fontSize:13}}>
            <div style={{fontSize:28,marginBottom:8}}>{tab==="mine"?"➕":"🌐"}</div>
            <div style={{fontWeight:600}}>{tab==="mine"?"나만의 주제를 만들어보세요!":"아직 공유된 주제가 없어요"}</div>
            <div style={{fontSize:11,marginTop:4}}>{tab==="mine"?"어떤 주제든 AI가 판별해 드립니다":"내 주제 탭에서 주제를 만들고 공유해보세요!"}</div>
          </div>
        ):(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(195px,1fr))",gap:12}}>
            {current.map(t=><Card key={t.id} topic={t} deletable={tab==="mine"}/>)}
          </div>
        )}

        <div style={{marginTop:24,display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div style={{padding:"16px 18px",background:`linear-gradient(135deg,${THEME.yellow}18,${THEME.orange}0a)`,borderRadius:14,border:`1.5px solid ${THEME.yellow}44`}}>
            <div style={{fontWeight:700,fontSize:13,color:THEME.text,marginBottom:5}}>⭐ 점수 시스템</div>
            <div style={{fontSize:11,color:THEME.textSub,lineHeight:1.9}}>
              AI가 답의 희귀도를 직접 판단해 <b style={{color:THEME.text}}>10~100점</b>을 부여해요.<br/>
              <span style={{color:"#15803d",fontWeight:700}}>🌟 81~100pt</span> 초희귀 &nbsp;
              <span style={{color:THEME.green,fontWeight:700}}>✨ 61~80pt</span> 희귀<br/>
              <span style={{color:THEME.yellow,fontWeight:700}}>👍 41~60pt</span> 보통 &nbsp;
              <span style={{color:THEME.orange,fontWeight:700}}>😐 21~40pt</span> 흔함 &nbsp;
              <span style={{color:"#ef4444",fontWeight:700}}>💤 10~20pt</span> 매우 흔함
            </div>
          </div>
          <div style={{padding:"16px 18px",background:`linear-gradient(135deg,${THEME.sky}18,${THEME.bgDark})`,borderRadius:14,border:`1.5px dashed ${THEME.border}`}}>
            <div style={{fontWeight:700,fontSize:13,color:THEME.text,marginBottom:5}}>💡 게임 방법</div>
            <div style={{fontSize:11,color:THEME.textSub,lineHeight:1.9}}>A~Z 각 칸에 알파벳으로 시작하는 단어를 입력하고 Enter를 누르세요. AI가 실시간으로 정답 여부를 판별합니다. 26칸을 모두 채우면 결과 화면으로!</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// APP ROOT
// ═══════════════════════════════════════════════════════
export default function App(){
  const [screen,setScreen]=useState("lobby");
  const [activeTopic,setActive]=useState(null);
  const [showCreate,setShowCreate]=useState(false);
  const [,rerender]=useState(0);
  return(
    <>
      {screen==="lobby"
        ?<Lobby onSelect={t=>{setActive(t);setScreen("quiz");}} onCreateTopic={()=>setShowCreate(true)}/>
        :<QuizScreen topic={activeTopic} onBack={()=>{setActive(null);setScreen("lobby");}}/>
      }
      {showCreate&&<CreateModal onClose={()=>setShowCreate(false)} onSave={()=>{setShowCreate(false);rerender(n=>n+1);}}/>}
    </>
  );
}
