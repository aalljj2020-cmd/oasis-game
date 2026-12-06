/* القوانين والتلميحات والعملات واللمس */
(()=>{
"use strict";
const $=id=>document.getElementById(id);


const SAVE="oasisAnimals_save_v21";
const AUTO_COST=100, CHOOSE_COST=200;
const START_COINS=500, START_CAMELS=5;
const fresh=()=>({stage:1,coins:START_COINS,streak:0,wins:0,freeHints:START_CAMELS,starterGift:true,lastHintMilestone:0,totalStars:0,sound:true,vibrate:true});

let endTimer=null;
let data=fresh(), puzzle=null, marks=[], hearts=3, finished=false, paused=false, audioCtx=null, hintTimer=null;
const HINT_STEP_MS=220;

function playTone(freq, duration=0.11, type="sine", gainVal=0.075){
 if(!data.sound)return;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return;
  if(!audioCtx)audioCtx=new Ctx();
  if(audioCtx.state==="suspended")audioCtx.resume();
  const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
  osc.type=type; osc.frequency.value=freq;
  gain.gain.setValueAtTime(gainVal,audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+duration);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime+duration);
 }catch{}
}

function vibrateDevice(pattern){
 if(!data.vibrate)return;
 try{
  if(navigator&&typeof navigator.vibrate==="function"){
   navigator.vibrate(pattern);
  }
 }catch{}
}

function load(){
 try{
  const v=JSON.parse(localStorage.getItem(SAVE));
  if(v&&typeof v==="object"){
   data={...fresh(),...v};
   // هدية البداية لمن عنده حفظ سابق (مرة واحدة فقط)
   if(!v.starterGift){
    data.coins+=START_COINS;
    data.freeHints+=START_CAMELS;
    data.starterGift=true;
    save();
   }
  }
 }catch{}
}
function save(){
 try{localStorage.setItem(SAVE,JSON.stringify(data));}catch{}
}

const multiplier=()=>Math.min(5,Math.max(1,data.streak));

// الصعوبة والحجم والقلوب: انظر js/levels.js

function showScreen(id){
 const home=$("home"), game=$("game");
 if(home)home.classList.toggle("active",id==="home");
 if(game)game.classList.toggle("active",id==="game");
 document.body.dataset.screen=id;
 window.scrollTo({top:0,behavior:"instant"});
}

function updateHome(){
 const mult=multiplier(), isMax=mult>=5;
 $("homeStreak").textContent=data.streak;
 $("homeCoins").textContent=data.coins.toLocaleString("en-US");
 const nowLv=levelInfo(data.stage);
 $("homeStage").textContent=data.stage+(nowLv.challenge?" ★":"");
 $("startGame").querySelector(".play-label").textContent=(puzzle&&!finished)?"استئناف الرحلة":"انطلق إلى الواحة";
}


function updateColorTracker(){
 if(!puzzle)return;
 const tracker=$("colorTracker");
 const n=puzzle.n;
 const solvedColors=new Set();
 for(let i=0;i<n*n;i++){
  if(marks[i]===2||marks[i]===4) solvedColors.add(puzzle.regions[i]);
 }

 if(tracker.children.length!==n){
  tracker.replaceChildren();
  for(let k=0;k<n;k++){
   const badge=document.createElement("div");
   badge.className="track-badge";
   badge.style.setProperty("--badge-color",COLORS[k%COLORS.length]);
   badge.title="اللون "+(k+1);
   tracker.append(badge);
  }
 }

 for(let k=0;k<n;k++){
  const badge=tracker.children[k];
  const isDone=solvedColors.has(k);
  const wasDone=badge.classList.contains("solved");
  if(isDone&&!wasDone){
   badge.classList.add("solved");
   badge.replaceChildren(Hedgehog.create("hedgehog-done"));
  }else if(!isDone&&(wasDone||!badge.firstChild)){
   badge.classList.remove("solved");
   badge.replaceChildren(Hedgehog.create("silhouette"));
  }
 }
}

function createXMark(isWrong, animateIn){
 const wrap=document.createElement("span");
 wrap.className="mark";
 const box=document.createElement("span");
 box.className="x-mark"+(isWrong?" wrong-x":"")+(animateIn?" draw-in":"");
 const b1=document.createElement("span");
 b1.className="x-bar x-bar-1";
 const b2=document.createElement("span");
 b2.className="x-bar x-bar-2";
 box.append(b1,b2);
 wrap.append(box);
 return wrap;
}

function pulseCellBounce(i){
 const cell=$("board").children[i];
 if(!cell)return;
 cell.classList.remove("tap-bounce");
 void cell.offsetWidth;
 cell.classList.add("tap-bounce");
}

function buildBoard(){
 if(!puzzle)return;
 const n=puzzle.n, B=$("board");
 B.style.setProperty("--size",n);
 B.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;
 B.style.gridTemplateRows=`repeat(${n},minmax(0,1fr))`;
 B.replaceChildren();

 for(let i=0;i<n*n;i++){
  const b=document.createElement("button");
  const k=puzzle.regions[i];
  b.type="button";
  b.className="cell";
  b.style.setProperty("--cell",COLORS[Math.max(0,k)%COLORS.length]);
  b.dataset.index=i;
  b.setAttribute("aria-label",`صف ${Math.floor(i/n)+1} عمود ${i%n+1}`);
  B.append(b);
  paintCellDOM(i,false);
 }
 updateColorTracker();
 updateHUD();
}

function paintCellDOM(i,animate=true){
 const cell=$("board").children[i];
 if(!cell)return;
 const v=marks[i];
 cell.classList.toggle("hedgehog-placed",v===2 || v===4);
 cell.replaceChildren();

 if(v===1){
  cell.append(createXMark(false,animate));
 }else if(v===3){
  cell.append(createXMark(true,animate));
 }else if(v===2||v===4){
  const s=document.createElement("span");
  s.className="mark hedgehog-mark";
  s.append(Hedgehog.create());
  cell.append(s);
 }
}

function eraseCellDOM(i){
 const cell=$("board").children[i];
 if(!cell)return;
 const xBox=cell.querySelector(".x-mark");
 if(xBox){
  xBox.classList.remove("draw-in");
  xBox.classList.add("erase-out");
  setTimeout(()=>{
   if(marks[i]===0)cell.replaceChildren();
  },155);
 }else{
  cell.replaceChildren();
 }
}

function updateHUD(){
 const mult=multiplier(), isMax=mult>=5;
 const shown=levelInfo(puzzle&&puzzle.level?puzzle.level.stage:data.stage);
 $("stagePill").textContent="المرحلة "+shown.stage+(shown.challenge?" · تحدي":"");
 $("stagePill").classList.toggle("challenge",shown.challenge);
 const heartBox=$("hearts");
 heartBox.replaceChildren();
 for(let k=0;k<hearts;k++){
  const hi=document.createElement("img");
  hi.src="assets/ui/heart_red.svg"; hi.alt="♥"; hi.className="heart-i"; hi.draggable=false;
  heartBox.append(hi);
 }
 if(!hearts)heartBox.textContent="—";
 $("gameCoins").textContent=data.coins.toLocaleString("en-US");
 $("gameMultiplier").textContent="×"+mult+(isMax?" ★":"");
 $("gameMultBox").classList.toggle("max-mult",isMax);
 $("freeHintCount").textContent=data.freeHints+" مجاني";
 $("autoHint").disabled=finished||paused||data.coins<AUTO_COST;
 $("chooseHint").disabled=finished||paused||data.coins<CHOOSE_COST;
 $("freeHint").disabled=finished||paused||data.freeHints<1;
}

function startStage(){
 clearTimeout(hintTimer);
 clearTimeout(endTimer);
 Hedgehog.stop();
 showScreen("game");
 const lv=levelInfo(data.stage);
 const n=lv.size;
 hearts=lv.hearts;
 finished=false;
 paused=false;
 setNotice("جاري توليد لغز منطقي...");
 
 setTimeout(()=>{
  puzzle=generatePuzzle(n,data.stage,lv.tier);
  puzzle.level=lv;
  marks=Array(n*n).fill(0);
  buildBoard();
  setNotice("ضع قنفذاً واحداً في كل صف وعمود ولون");
  playTone(520,0.12,"triangle",0.07);

  if(puzzle.givens && puzzle.givens.length > 0) {
    setTimeout(() => {
      if(finished) return; 
      puzzle.givens.forEach(g => {
        marks[g.index] = 4;
        paintCellDOM(g.index, true);
        pulseCellBounce(g.index);
      });
      playTone(880, 0.2, "sine", 0.1);
      vibrateDevice([50, 30, 50]);
      setNotice("مفتاح الحل! 🎁");
      updateColorTracker();
    }, 850);
  }
 }, 100);
}

function resumeGame(){
 showScreen("game");
 if(puzzle&&!finished){
  buildBoard();
 }else{
  startStage();
 }
}

function setNotice(t){$("notice").textContent=t;}

function wrongMove(i){
 marks[i]=3;
 paintCellDOM(i,true);
 const cell=$("board").children[i];
 if(cell){
  cell.classList.remove("wrong");
  void cell.offsetWidth;
  cell.classList.add("wrong");
 }
 Hedgehog.play("sad",cell);
 hearts--;
 playTone(190,0.22,"sawtooth",0.07);
 vibrateDevice([70,40,90]);
 updateHUD();

 if(hearts<=0){
  finished=true;
  data.streak=0;
  save();
  updateHome();
  updateHUD();
  setNotice("انتهت القلوب! ستُعاد المرحلة نفسها الآن.");
  endTimer=setTimeout(()=>{
  showModal(
   "انتهت القلوب",
   "💔",
   puzzle.level&&puzzle.level.challenge
    ?"خسرت قلبك الوحيد في مرحلة التحدي وتصفّرت السلسلة إلى ×1. سنعيد نفس المرحلة."
    :"نفدت قلوبك الثلاثة وتصفّرت السلسلة إلى ×1. سنعيد نفس المرحلة في هذه الصفحة.",
   [{text:"إعادة نفس المرحلة",primary:true,fn:retrySamePuzzle}],
   false 
  );
  },Hedgehog.total());
 }else{
  setNotice("اختيار خاطئ — خسرت قلباً واحداً");
 }
}

function placeHedgehog(i){
 if(finished||paused||!puzzle||marks[i]===2||marks[i]===4)return;
 if(marks[i]===4){
  setNotice("هذا مفتاح الحل");
  return;
 }
 if(marks[i]===1){
  setNotice("هذا المربع مستبعد بعلامة ✕");
  return;
 }
 if(marks[i]===3){
  setNotice("هذا المربع خاطئ سابقاً");
  return;
 }
 const r=Math.floor(i/puzzle.n), c=i%puzzle.n;
 if(puzzle.solution[r]===c){
  marks[i]=2;
  paintCellDOM(i,true);
  pulseCellBounce(i);
  updateColorTracker();
  playTone(660,0.14,"sine",0.08);
  vibrateDevice(25);
  cheer();
  const leftCount=puzzle.n-marks.filter(m=>m===2||m===4).length;
  setNotice(leftCount>0?`أحسنت! بقي ${leftCount} ${leftCount===1?"قنفذ":"قنافذ"}`:"ممتاز! اكتملت جميع القنافذ");
  checkWin();
 }else{
  wrongMove(i);
 }
}

// أول قنفذ يبقى ثابت، ومن الثاني تفرح القنافذ المكتشفة
function cheer(){
 if(marks.filter(m=>m===2||m===4).length>1)Hedgehog.play("happy");
}

function checkWin(){
 const n=puzzle.n;
 for(let r=0;r<n;r++){
  const idx=r*n+puzzle.solution[r];
  if(marks[idx]!==2 && marks[idx]!==4)return;
 }
 
 finished=true;
 
 for(let i=0; i<n*n; i++){
   if(marks[i] !== 2 && marks[i] !== 4) {
     marks[i] = 1;
     paintCellDOM(i, true);
   }
 }

 const wasChallenge=!!(puzzle.level&&puzzle.level.challenge);
 data.streak++;
 data.wins++;
 data.stage++;
 const mult=multiplier();
 const reward=(wasChallenge?LEVELS.CHALLENGE_REWARD:hearts)*mult;
 data.coins+=reward;
 data.totalStars+=hearts;

 const milestone=Math.floor(data.wins/10);
 if(milestone>data.lastHintMilestone){
  const gained=milestone-data.lastHintMilestone;
  data.freeHints+=gained;
  data.lastHintMilestone=milestone;
 }
 save();
 updateHome();
 updateHUD();
 playTone(880,0.25,"triangle",0.09);
 vibrateDevice([35,30,55]);
 
 endTimer=setTimeout(() => {
   showWin(wasChallenge,reward);

 }, Hedgehog.total());
}

function retrySamePuzzle(){
 if(!puzzle)return;
 Hedgehog.stop();
 marks=Array(puzzle.n*puzzle.n).fill(0);
 hearts=puzzle.level?puzzle.level.hearts:LEVELS.NORMAL_HEARTS;
 finished=false;
 paused=false;
 closeModal();
 buildBoard();
 
 if(puzzle.givens && puzzle.givens.length > 0) {
   setTimeout(() => {
     if(finished) return;
     puzzle.givens.forEach(g => {
       marks[g.index] = 4;
       paintCellDOM(g.index, true);
       pulseCellBounce(g.index);
     });
     updateColorTracker();
   }, 850);
 }

 setNotice("بدأت من جديد — نفس اللغز والمضاعف ×1");
}

function hintReveal(){
 if(finished||paused||!puzzle)return;
 if(data.freeHints<1){
  setNotice("ما عندك تلميحات مجانية حالياً");
  return;
 }
 const n=puzzle.n;
 const targetIdx=puzzle.solution.map((c,r)=>r*n+c).find(x=>marks[x]!==2&&marks[x]!==4);
 if(targetIdx===undefined)return;
 data.freeHints--;
 save();
 marks[targetIdx]=2;
 paintCellDOM(targetIdx,true);
 pulseCellBounce(targetIdx);
 updateColorTracker();
 updateHUD();
 updateHome();
 playTone(740,0.16,"sine",0.08);
 vibrateDevice(25);
 cheer();
 setNotice("كشفنا لك موقع القنفذ الصحيح");
 checkWin();
}

// المربعات التي سيضع عليها التلميح X: حتى 80٪ من مربعات اللون، دون لمس موقع القنفذ
function hintTargets(color){
 const n=puzzle.n, cells=[];
 for(let i=0;i<n*n;i++)if(puzzle.regions[i]===color)cells.push(i);
 if(cells.some(i=>marks[i]===2||marks[i]===4))return [];
 const others=cells.filter(i=>puzzle.solution[Math.floor(i/n)]!==(i%n));
 const goal=Math.min(others.length,Math.round(cells.length*0.8));
 const marked=others.filter(i=>marks[i]===1||marks[i]===3).length;
 return shuffled(others.filter(i=>marks[i]===0)).slice(0,Math.max(0,goal-marked));
}

// يرسم علامات X واحدة بعد الأخرى كأن اللاعب يضعها بنفسه
function excludeHint(color,targets){
 const n=puzzle.n;
 // لو اللاعب حاط X بالغلط على موقع القنفذ في هذا اللون نمسحها
 marks.forEach((m,i)=>{
  if(m===1&&puzzle.regions[i]===color&&puzzle.solution[Math.floor(i/n)]===(i%n)){
   marks[i]=0;
   eraseCellDOM(i);
  }
 });
 const queue=targets.slice().sort((a,b)=>a-b);
 paused=true;
 updateHUD();
 setNotice("جاري استبعاد المربعات...");
 const step=()=>{
  const i=queue.shift();
  marks[i]=1;
  paintCellDOM(i,true);
  pulseCellBounce(i);
  playTone(480,0.06,"sine",0.05);
  vibrateDevice(12);
  if(queue.length){
   hintTimer=setTimeout(step,HINT_STEP_MS);
  }else{
   paused=false;
   updateHUD();
   setNotice("استبعدنا 80٪ من مربعات اللون دون المساس بموقع القنفذ");
  }
 };
 hintTimer=setTimeout(step,HINT_STEP_MS);
}

// تنفيذ أي ضغطة معلّقة قبل بدء التلميح
function settlePendingTap(){
 if(!pendingSingle)return;
 clearTimeout(singleTapTimer);
 flushSingleTap();
}

function buyAutoHint(){
 if(finished||paused||!puzzle)return;
 if(data.coins<AUTO_COST){
  setNotice(`رصيدك لا يكفي — تحتاج ${AUTO_COST} عملة`);
  return;
 }
 settlePendingTap();
 // نختار عشوائياً من الألوان الأكثر فائدة (التي سيوضع فيها أكبر عدد من X)
 const options=shuffled([...Array(puzzle.n).keys()]).map(k=>({k,t:hintTargets(k)})).filter(o=>o.t.length);
 if(!options.length){
  setNotice("لا توجد خانات مناسبة للتلميح في هذا اللغز");
  return;
 }
 const most=Math.max(...options.map(o=>o.t.length));
 const best=options.find(o=>o.t.length===most);
 data.coins-=AUTO_COST;
 save();
 excludeHint(best.k,best.t);
 updateHome();
}

function buyChosenHint(color){
 if(finished||paused||!puzzle)return;
 if(data.coins<CHOOSE_COST){
  setNotice(`رصيدك لا يكفي — تحتاج ${CHOOSE_COST} عملة`);
  return;
 }
 settlePendingTap();
 const targets=hintTargets(color);
 if(!targets.length){
  setNotice("هذا اللون لا يحتوي على مربعات قابلة للاستبعاد حالياً!");
  closeModal();
  return;
 }
 data.coins-=CHOOSE_COST;
 save();
 closeModal();
 excludeHint(color,targets);
 updateHome();
}

function showColorPicker(){
 if(finished||paused||!puzzle)return;
 if(data.coins<CHOOSE_COST){
  setNotice(`تحتاج ${CHOOSE_COST} عملة لاختيار اللون`);
  return;
 }
 const wrap=document.createElement("div");
 wrap.className="color-pick";
 for(let k=0;k<puzzle.n;k++){
  const b=document.createElement("button");
  b.type="button";
  b.style.background=COLORS[k%COLORS.length];
  b.title="اللون "+(k+1);
  b.onclick=()=>buyChosenHint(k);
  wrap.append(b);
 }
 showModal(
  "اختر اللون",
  "🎨",
  `سيتم استبعاد 80٪ من مربعات اللون الذي تختاره مقابل ${CHOOSE_COST} عملة.`,
  [{text:"إلغاء",fn:closeModal}]
 );
 $("modal").append(wrap);
}

function showModal(title,emoji,desc,actions, dismissible=true){
 const modal=$("modal");
 modal.replaceChildren();modal.classList.remove("win");
 const e=document.createElement("div");e.className="modal-emoji";e.textContent=emoji;
 const h=document.createElement("h2");h.textContent=title;
 
 let p=null;
 if(desc && desc.trim() !== ""){
   p=document.createElement("p");
   p.textContent=desc;
 }

 const row=document.createElement("div");row.className="modal-actions";
 actions.forEach(a=>{
  const b=document.createElement("button");
  b.type="button";
  b.className=a.primary?"primary":"secondary";
  b.textContent=a.text;
  b.onclick=a.fn;
  row.append(b);
 });
 
 if(p) modal.append(e,h,p,row);
 else modal.append(e,h,row);

 $("modalBackdrop").classList.add("show");
 $("modalBackdrop").dataset.dismissible = dismissible ? "true" : "false";
}

let winTimer=null;
function closeModal(){clearInterval(winTimer);$("modalBackdrop").classList.remove("show");}

// نافذة الفوز: قنفذ فرحان يقفز، تهانينا، وزر المرحلة التالية كبير بالنص (شكل فقط)
function showWin(wasChallenge,reward){
 const modal=$("modal");
 modal.replaceChildren();
 modal.classList.add("win");
 const img=document.createElement("img");
 img.className="win-hog";img.draggable=false;img.alt="";img.src=SKIN.happy[0];
 let f=0;clearInterval(winTimer);
 winTimer=setInterval(()=>{f=(f+1)%SKIN.happy.length;img.src=SKIN.happy[f];},SKIN.frameMs);
 const h=document.createElement("h2");h.textContent=wasChallenge?"تهانينا! انتصرت في التحدي":"تهانينا!";
 const p=document.createElement("p");p.textContent="حصلت على "+reward+" عملة";
 const b=document.createElement("button");b.type="button";b.className="primary next-big";
 const t1=document.createElement("span");t1.textContent="المرحلة التالية";
 const t2=document.createElement("strong");t2.textContent=data.stage;
 b.append(t1,t2);
 b.onclick=()=>{closeModal();startStage();};
 modal.append(img,h,p,b);
 $("modalBackdrop").classList.add("show");
 $("modalBackdrop").dataset.dismissible="false";
}

function showSettings(){
 const modal=$("modal");
 modal.replaceChildren();

 const e=document.createElement("div");e.className="modal-emoji";e.textContent="⚙";
 const h=document.createElement("h2");h.textContent="الإعدادات";
 const p=document.createElement("p");p.textContent="تحكّم بتشغيل أو إيقاف الصوت والهزاز.";

 const box=document.createElement("div");

 const soundRow=document.createElement("div");soundRow.className="setting-item";
 const soundLabel=document.createElement("strong");soundLabel.textContent="🔊 الصوت";
 const soundBtn=document.createElement("button");
 soundBtn.type="button";
 soundBtn.className="toggle-btn "+(data.sound?"on":"off");
 soundBtn.textContent=data.sound?"مشغّل":"مطفأ";
 soundBtn.onclick=()=>{
  data.sound=!data.sound;
  save();
  if(data.sound)playTone(620,0.09,"sine",0.07);
  showSettings();
 };
 soundRow.append(soundLabel,soundBtn);

 const vibRow=document.createElement("div");vibRow.className="setting-item";
 const vibLabel=document.createElement("strong");vibLabel.textContent="📳 الهزاز";
 const vibBtn=document.createElement("button");
 vibBtn.type="button";
 vibBtn.className="toggle-btn "+(data.vibrate?"on":"off");
 vibBtn.textContent=data.vibrate?"مشغّل":"مطفأ";
 vibBtn.onclick=()=>{
  data.vibrate=!data.vibrate;
  save();
  if(data.vibrate)vibrateDevice(30);
  showSettings();
 };
 vibRow.append(vibLabel,vibBtn);

 box.append(soundRow,vibRow);

 const closeBtn=document.createElement("button");
 closeBtn.type="button";
 closeBtn.className="primary";
 closeBtn.textContent="إغلاق";
 closeBtn.onclick=closeModal;

 modal.append(e,h,p,box,closeBtn);
 $("modalBackdrop").classList.add("show");
 $("modalBackdrop").dataset.dismissible = "true";
}

$("startGame").addEventListener("click",e=>{
 e.preventDefault();
 resumeGame();
});
$("homeBtn").onclick=()=>{showScreen("home");updateHome();};
$("freeHint").onclick=hintReveal;
$("autoHint").onclick=buyAutoHint;
$("chooseHint").onclick=showColorPicker;
$("settingsBtn").onclick=showSettings;
$("modalBackdrop").addEventListener("click",e=>{
 if(e.target===$("modalBackdrop") && $("modalBackdrop").dataset.dismissible === "true"){
  closeModal();
 }
});

const board=$("board");
let gesture=null, longPressTimer=null, singleTapTimer=null, pendingSingle=null;
const LONG_PRESS_MS=200; 
const DOUBLE_TAP_MS=200; 

function cellIndexFromPoint(clientX,clientY){
 if(!puzzle)return -1;
 const rect=board.getBoundingClientRect();
 if(clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return -1;
 const col=Math.min(puzzle.n-1,Math.max(0,Math.floor(((clientX-rect.left)/rect.width)*puzzle.n)));
 const row=Math.min(puzzle.n-1,Math.max(0,Math.floor(((clientY-rect.top)/rect.height)*puzzle.n)));
 return row*puzzle.n+col;
}

function applyDragMode(i,mode){
 if(finished||paused||!puzzle||i<0)return;
 if(marks[i]===2||marks[i]===3||marks[i]===4)return; 
 if(mode==="draw"&&marks[i]===0){
  marks[i]=1;
  paintCellDOM(i,true);
  pulseCellBounce(i);
  playTone(470,0.045,"sine",0.04);
  vibrateDevice(10);
 }else if(mode==="erase"&&marks[i]===1){
  marks[i]=0;
  eraseCellDOM(i);
  pulseCellBounce(i);
  playTone(350,0.045,"sine",0.04);
  vibrateDevice(10);
 }
}

function paintLineBetween(fromIdx,toIdx,seenSet,mode){
 if(!puzzle||fromIdx<0||toIdx<0)return;
 const n=puzzle.n;
 let x0=fromIdx%n, y0=Math.floor(fromIdx/n);
 const x1=toIdx%n, y1=Math.floor(toIdx/n);
 const dx=Math.abs(x1-x0), sx=x0<x1?1:-1;
 const dy=-Math.abs(y1-y0), sy=y0<y1?1:-1;
 let err=dx+dy;

 while(true){
  const idx=y0*n+x0;
  if(!seenSet.has(idx)){
   seenSet.add(idx);
   applyDragMode(idx,mode);
  }
  if(x0===x1&&y0===y1)break;
  const e2=2*err;
  if(e2>=dy){err+=dy;x0+=sx;}
  if(e2<=dx){err+=dx;y0+=sy;}
 }
}

function flushSingleTap(){
 if(!pendingSingle)return;
 const i=pendingSingle.index;
 pendingSingle=null; singleTapTimer=null;
 if(finished||paused||!puzzle)return;
 if(marks[i]===2||marks[i]===4)return; 
 if(marks[i]===3){
  setNotice("هذا مربع خاطئ سابقاً ولا يمكن إزالته");
  return;
 }
 const prev=marks[i];
 if(prev===1){
  marks[i]=0;
  eraseCellDOM(i);
  pulseCellBounce(i);
  playTone(360,0.06,"sine",0.05);
  vibrateDevice(12);
  setNotice("ألغيت علامة X");
 }else{
  marks[i]=1;
  paintCellDOM(i,true);
  pulseCellBounce(i);
  playTone(480,0.06,"sine",0.05);
  vibrateDevice(12);
  setNotice("تم وضع علامة X");
 }
}

function activateDragIfNeeded(g){
 if(g.long||g.double)return;
 g.long=true;
 g.mode=marks[g.start]===1?"erase":"draw";
 applyDragMode(g.start,g.mode);
 setNotice(g.mode==="erase"?"اسحب لمسح علامات X":"اسحب لرسم علامات X");
}

board.addEventListener("pointerdown",e=>{
 const cell=e.target.closest(".cell");
 if(!cell||finished||paused||!puzzle)return;
 const i=Number(cell.dataset.index), now=Date.now();

 let isDouble=false;
 if(pendingSingle&&pendingSingle.index===i&&now-pendingSingle.time<=DOUBLE_TAP_MS){
  isDouble=true;
  clearTimeout(singleTapTimer);
  singleTapTimer=null;
  pendingSingle=null;
 }else if(pendingSingle){
  clearTimeout(singleTapTimer);
  singleTapTimer=null;
  flushSingleTap();
 }

 gesture={id:e.pointerId,start:i,last:i,long:false,moved:false,double:isDouble,mode:null,seen:new Set([i])};
 try{board.setPointerCapture(e.pointerId);}catch{}

 if(!isDouble){
  longPressTimer=setTimeout(()=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   if(pendingSingle){clearTimeout(singleTapTimer);singleTapTimer=null;pendingSingle=null;}
   activateDragIfNeeded(gesture);
  },LONG_PRESS_MS);
 }
});

board.addEventListener("pointermove",e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 const i=cellIndexFromPoint(e.clientX,e.clientY);
 if(i<0)return;
 if(i!==gesture.start){
  gesture.moved=true;
  if(!gesture.long&&!gesture.double){
   clearTimeout(longPressTimer);
   if(pendingSingle){clearTimeout(singleTapTimer);singleTapTimer=null;pendingSingle=null;}
   activateDragIfNeeded(gesture);
  }
 }
 if(gesture.long&&i!==gesture.last){
  paintLineBetween(gesture.last,i,gesture.seen,gesture.mode);
  gesture.last=i;
 }
});

function endGesture(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 clearTimeout(longPressTimer);
 const g=gesture;
 gesture=null;

 if(g.double){
  if(g.moved)return;
  if(marks[g.start]===1){
   marks[g.start]=0;
   paintCellDOM(g.start,false);
  }
  placeHedgehog(g.start);
  return;
 }
 if(g.long){
  setNotice(g.mode==="erase"?"اكتمل مسح علامات X":"اكتمل رسم علامات X");
  return;
 }
 if(g.moved)return;

 pendingSingle={index:g.start,time:Date.now()};
 singleTapTimer=setTimeout(flushSingleTap,DOUBLE_TAP_MS);
}

board.addEventListener("pointerup",endGesture);
board.addEventListener("pointercancel",e=>{
 clearTimeout(longPressTimer);
 if(gesture&&gesture.id===e.pointerId)gesture=null;
});

// منع تحديد النص والقائمة عند الضغط الطويل
document.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("selectstart",e=>e.preventDefault());

load();
updateHome();
})();
