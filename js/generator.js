/* توليد اللغز والتحقق منه.
   كل لغز يخرج من هنا له حل واحد فقط (يتأكد منه الكود قبل ما يعرضه). */
"use strict";

function shuffled(arr){
 const a=arr.slice();
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}

function solutionFor(n){
 const cols=Array(n).fill(false), path=Array(n).fill(-1);
 function go(r){
  if(r===n)return true;
  for(const c of shuffled([...Array(n).keys()])){
   if(cols[c]||(r>0&&Math.abs(path[r-1]-c)<=1))continue;
   cols[c]=true; path[r]=c;
   if(go(r+1))return true;
   cols[c]=false;
  }
  return false;
 }
 if(go(0))return path;

 const fallback=Array(n).fill(-1), used=Array(n).fill(false);
 for(let r=0;r<n;r++){
  for(let c=0;c<n;c++){
   if(!used[c]&&(r===0||Math.abs(fallback[r-1]-c)>1)){
    used[c]=true; fallback[r]=c; break;
   }
  }
 }
 return fallback;
}

function isAdjacent(a,b,n){
 const r1=Math.floor(a/n), c1=a%n, r2=Math.floor(b/n), c2=b%n;
 return Math.abs(r1-r2)<=1&&Math.abs(c1-c2)<=1;
}

// مواصفات كل مستوى: spread=تفاوت أحجام المناطق، strip=احتمال المناطق الطويلة،
// single=احتمال وجود منطقة من مربع واحد، logic=يُفضّل لغز ينحل بالمنطق البسيط
const TIER_PROFILE={
 easy:      {spread:1.0, strip:0.15, single:0.30, logic:true},
 medium:    {spread:1.6, strip:0.30, single:0.15, logic:true},
 hard:      {spread:2.2, strip:0.40, single:0.05, logic:false},
 challenge: {spread:2.6, strip:0.50, single:0.00, logic:false}
};

function neighbors4(i,n){
 const r=Math.floor(i/n), c=i%n, out=[];
 if(r>0)out.push(i-n);
 if(r<n-1)out.push(i+n);
 if(c>0)out.push(i-1);
 if(c<n-1)out.push(i+1);
 return out;
}

// يبني مناطق متصلة بأحجام متنوعة (كبيرة وصغيرة وطويلة)، وكل منطقة فيها خانة من الحل
function growRegions(solution,n,tier){
 const prof=TIER_PROFILE[tier]||TIER_PROFILE.medium;
 const N=n*n, regions=Array(N).fill(-1);
 const sol=solution.map((c,r)=>r*n+c);
 const single=Array(n).fill(false);
 if(Math.random()<prof.single)single[Math.floor(Math.random()*n)]=true;

 const w=Array.from({length:n},(_,k)=>single[k]?0:0.35+Math.random()*prof.spread);
 const sum=w.reduce((a,b)=>a+b,0)||1;
 const target=w.map((x,k)=>single[k]?1:Math.max(2,x/sum*(N-single.filter(Boolean).length)));
 const dir=Array.from({length:n},()=>Math.random()<prof.strip?(Math.random()<0.5?1:n):0);

 const cells=Array.from({length:n},()=>[]);
 sol.forEach((idx,k)=>{regions[idx]=k;cells[k].push(idx);});
 let left=N-n;

 while(left>0){
  const order=shuffled([...Array(n).keys()]).sort((a,b)=>cells[a].length/target[a]-cells[b].length/target[b]);
  let grew=false;
  for(const k of order){
   if(single[k])continue;
   const cand=[];
   for(const c of cells[k])for(const nb of neighbors4(c,n))if(regions[nb]===-1)cand.push([nb,c]);
   if(!cand.length)continue;
   let pick=cand[Math.floor(Math.random()*cand.length)];
   if(dir[k]&&Math.random()<0.8){
    const aligned=cand.filter(([nb,c])=>Math.abs(nb-c)===dir[k]);
    if(aligned.length)pick=aligned[Math.floor(Math.random()*aligned.length)];
   }
   regions[pick[0]]=k;cells[k].push(pick[0]);left--;grew=true;
   break;
  }
  if(!grew)break;
 }
 // أي مربع بقي بدون منطقة ينضم لأقرب منطقة مجاورة
 for(let guard=0;left>0&&guard<N;guard++){
  for(let i=0;i<N;i++){
   if(regions[i]!==-1)continue;
   const adj=neighbors4(i,n).map(j=>regions[j]).filter(v=>v!==-1);
   if(adj.length){regions[i]=adj[Math.floor(Math.random()*adj.length)];left--;}
  }
 }
 return regions;
}

// يرجع حتى limit حل للغز (كل حل: رقم العمود لكل صف)
function findSolutions(regions,n,limit=2){
 const out=[], cols=Array(n).fill(false), regs=Array(n).fill(false), path=Array(n).fill(-1);
 (function go(row){
  if(out.length>=limit)return;
  if(row===n){out.push(path.slice());return;}
  for(let c=0;c<n;c++){
   if(cols[c])continue;
   const g=regions[row*n+c];
   if(regs[g])continue;
   if(row>0&&Math.abs(c-path[row-1])<=1)continue;
   cols[c]=regs[g]=true;path[row]=c;
   go(row+1);
   cols[c]=regs[g]=false;
  }
 })(0);
 return out;
}

function countSolutions(regions,n,limit=2){
 return findSolutions(regions,n,limit).length;
}

// هل تبقى المنطقة متصلة لو شلنا منها المربع i؟
function stillConnected(regions,n,region,removed){
 const members=[];
 for(let j=0;j<n*n;j++)if(regions[j]===region&&j!==removed)members.push(j);
 if(!members.length)return false;
 const seen=new Set([members[0]]), stack=[members[0]];
 while(stack.length){
  const c=stack.pop();
  for(const nb of neighbors4(c,n))if(regions[nb]===region&&nb!==removed&&!seen.has(nb)){seen.add(nb);stack.push(nb);}
 }
 return seen.size===members.length;
}

// إذا للغز حل ثاني، نغيّر منطقة مربع واحد من الحل الثاني حتى يبطل، ونكرر لين يبقى حل واحد
function makeUnique(regions,solution,n,maxIter=200){
 const solCells=new Set(solution.map((c,r)=>r*n+c));
 for(let it=0;it<maxIter;it++){
  const sols=findSolutions(regions,n,2);
  if(sols.length===1)return true;
  if(!sols.length)return false;
  const alt=sols.find(s=>s.some((c,r)=>c!==solution[r]));
  const moves=[];
  alt.forEach((c,r)=>{
   const i=r*n+c;
   if(solCells.has(i))return;
   const g=regions[i];
   for(const j of neighbors4(i,n)){
    const h=regions[j];
    if(h!==g&&stillConnected(regions,n,g,i))moves.push([i,h]);
   }
  });
  if(!moves.length)return false;
  const [i,h]=moves[Math.floor(Math.random()*moves.length)];
  regions[i]=h;
 }
 return false;
}

// محرك التحليل المنطقي
function isLogicallySolvable(regions, n, givenIndices = []) {
 let board = Array(n * n).fill(0); // 0=مجهول, 1=قنفذ, -1=مستبعد
 givenIndices.forEach(idx => board[idx] = 1);
 
 let changed = true;
 while (changed) {
  changed = false;
  
  for (let i = 0; i < n * n; i++) {
   if (board[i] === 1) {
    const row = Math.floor(i / n), col = i % n, reg = regions[i];
    for (let j = 0; j < n * n; j++) {
     if (board[j] === 0) {
      const r2 = Math.floor(j / n), c2 = j % n;
      if (row === r2 || col === c2 || regions[j] === reg || (Math.abs(row - r2) <= 1 && Math.abs(col - c2) <= 1)) {
       board[j] = -1;
       changed = true;
      }
     }
    }
   }
  }
  
  const checkNaked = (cells) => {
   let empty = cells.filter(i => board[i] === 0);
   let stars = cells.filter(i => board[i] === 1);
   if (stars.length === 0 && empty.length === 1) {
    board[empty[0]] = 1;
    changed = true;
   }
  };
  for (let r = 0; r < n; r++) {
   let cells = []; for (let c = 0; c < n; c++) cells.push(r * n + c);
   checkNaked(cells);
  }
  for (let c = 0; c < n; c++) {
   let cells = []; for (let r = 0; r < n; r++) cells.push(r * n + c);
   checkNaked(cells);
  }
  for (let reg = 0; reg < n; reg++) {
   let cells = []; for (let i = 0; i < n * n; i++) if (regions[i] === reg) cells.push(i);
   checkNaked(cells);
  }

  for (let reg = 0; reg < n; reg++) {
   let regCells = []; for (let i = 0; i < n * n; i++) if (regions[i] === reg) regCells.push(i);
   let empty = regCells.filter(i => board[i] === 0);
   let stars = regCells.filter(i => board[i] === 1);
   if (stars.length === 0 && empty.length > 1) {
    let rows = new Set(empty.map(i => Math.floor(i / n)));
    if (rows.size === 1) {
     let r = [...rows][0];
     for (let c = 0; c < n; c++) {
      let idx = r * n + c;
      if (board[idx] === 0 && regions[idx] !== reg) { board[idx] = -1; changed = true; }
     }
    }
    let cols = new Set(empty.map(i => i % n));
    if (cols.size === 1) {
     let c = [...cols][0];
     for (let r = 0; r < n; r++) {
      let idx = r * n + c;
      if (board[idx] === 0 && regions[idx] !== reg) { board[idx] = -1; changed = true; }
     }
    }
   }
  }

  for (let r = 0; r < n; r++) {
   let cells = []; for (let c = 0; c < n; c++) cells.push(r * n + c);
   let empty = cells.filter(i => board[i] === 0);
   let stars = cells.filter(i => board[i] === 1);
   if (stars.length === 0 && empty.length > 1) {
    let regs = new Set(empty.map(i => regions[i]));
    if (regs.size === 1) {
     let reg = [...regs][0];
     for (let i = 0; i < n * n; i++) {
      if (regions[i] === reg && !cells.includes(i) && board[i] === 0) { board[i] = -1; changed = true; }
     }
    }
   }
  }
  for (let c = 0; c < n; c++) {
   let cells = []; for (let r = 0; r < n; r++) cells.push(r * n + c);
   let empty = cells.filter(i => board[i] === 0);
   let stars = cells.filter(i => board[i] === 1);
   if (stars.length === 0 && empty.length > 1) {
    let regs = new Set(empty.map(i => regions[i]));
    if (regs.size === 1) {
     let reg = [...regs][0];
     for (let i = 0; i < n * n; i++) {
      if (regions[i] === reg && !cells.includes(i) && board[i] === 0) { board[i] = -1; changed = true; }
     }
    }
   }
  }
 }
 
 let starsCount = board.filter(v => v === 1).length;
 return starsCount === n;
}

// يولّد لغزاً بحل واحد مضمون. tier: easy | medium | hard | challenge
function generatePuzzle(n,stage,tier="medium"){
 const prof=TIER_PROFILE[tier]||TIER_PROFILE.medium;
 let best=null;
 for(let attempt=0;attempt<600;attempt++){
  const solution=solutionFor(n);
  const regions=growRegions(solution,n,tier);
  if(!makeUnique(regions,solution,n))continue;
  // نرفض المناطق الضخمة جداً، وأكثر من منطقة من مربع واحد
  const sizes=Array(n).fill(0);regions.forEach(r=>sizes[r]++);
  const tooBig=Math.max(...sizes)>Math.max(6,Math.round(n*n*0.28));
  const singles=sizes.filter(v=>v===1).length;
  if(attempt<300&&(tooBig||singles>(tier==="easy"?1:1)))continue;
  const puzzle={n,solution,regions,givens:[]};
  if(!best)best=puzzle;
  // نفضّل لغزاً ينحل بالمنطق البسيط في المراحل السهلة والمتوسطة، لكن لا ننتظر كثير
  if(!prof.logic||attempt>=120||isLogicallySolvable(regions,n,[]))return puzzle;
 }
 return best;
}
