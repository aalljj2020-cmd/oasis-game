/* توليد اللغز والتحقق منه (منقول كما هو من الملف الأصلي) */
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

function growLogicRegions(solution,n,stage){
 const regions=Array(n*n).fill(-1);
 const solIndices=solution.map((c,r)=>r*n+c);

 // نسبة ظهور المربعات الفردية (اللون الواحد) نادرة جداً
 const singleCellQuota = Math.random() < 0.6 ? 0 : 1;
 const singleSet=new Set(shuffled([...Array(n).keys()]).slice(0,Math.min(singleCellQuota,n-1)));

 const frontiers=Array.from({length:n},()=>[]);
 const sizes=Array(n).fill(1);
 const targetCaps=Array.from({length:n},(_,k)=>{
  if(singleSet.has(k))return 1;
  const roll=Math.random();
  if(roll<0.25)return 2;
  if(roll<0.55)return 3;
  if(roll<0.85)return 4;
  return Math.min(n, 6);
 });

 for(let r=0;r<n;r++){
  const idx=solIndices[r];
  regions[idx]=r;
  if(!singleSet.has(r)){
   frontiers[r].push(idx);
  }
 }

 let remaining=n*n-n, guard=0;

 while(remaining>0&&guard++<n*n*12){
  const activeColors=shuffled([...Array(n).keys()].filter(k=>!singleSet.has(k)&&frontiers[k].length>0));
  if(!activeColors.length)break;

  activeColors.sort((a,b)=>(sizes[a]/targetCaps[a])-(sizes[b]/targetCaps[b])+(Math.random()*0.4-0.2));

  for(const k of activeColors){
   if(remaining<=0)break;
   const f=frontiers[k];
   let expanded=false;
   while(f.length>0){
    const pickIdx=Math.floor(Math.random()*f.length);
    const cell=f[pickIdx];
    const r=Math.floor(cell/n), c=cell%n;
    const neighbors=[];
    if(r>0&&regions[(r-1)*n+c]===-1)neighbors.push((r-1)*n+c);
    if(r<n-1&&regions[(r+1)*n+c]===-1)neighbors.push((r+1)*n+c);
    if(c>0&&regions[r*n+(c-1)]===-1)neighbors.push(r*n+(c-1));
    if(c<n-1&&regions[r*n+(c+1)]===-1)neighbors.push(r*n+(c+1));

    if(neighbors.length>0){
     neighbors.sort((a,b)=>{
      const aNear=solIndices.some(s=>isAdjacent(a,s,n))?1:0;
      const bNear=solIndices.some(s=>isAdjacent(b,s,n))?1:0;
      return (bNear-aNear)+(Math.random()*0.6-0.3);
     });
     const nextCell=neighbors[0];
     regions[nextCell]=k;
     sizes[k]++;
     f.push(nextCell);
     remaining--;
     expanded=true;
     break;
    }else{
     f.splice(pickIdx,1);
    }
   }
   if(expanded&&sizes[k]>=targetCaps[k]){
    frontiers[k]=[];
   }
  }
 }

 let fillGuard=0;
 while(remaining>0&&fillGuard++<n*n*5){
  for(let i=0;i<n*n;i++){
   if(regions[i]!==-1)continue;
   const r=Math.floor(i/n), c=i%n;
   const adj=[
    r>0?regions[(r-1)*n+c]:-1,
    r<n-1?regions[(r+1)*n+c]:-1,
    c>0?regions[r*n+(c-1)]:-1,
    c<n-1?regions[r*n+(c+1)]:-1
   ].filter(v=>v!==-1&&!singleSet.has(v));

   if(adj.length){
    regions[i]=adj[Math.floor(Math.random()*adj.length)];
    remaining--;
   }
  }
  if(remaining>0&&fillGuard>n*n*2){
   for(let i=0;i<n*n;i++){
    if(regions[i]!==-1)continue;
    const r=Math.floor(i/n), c=i%n;
    const adj=[
     r>0?regions[(r-1)*n+c]:-1,
     r<n-1?regions[(r+1)*n+c]:-1,
     c>0?regions[r*n+(c-1)]:-1,
     c<n-1?regions[r*n+(c+1)]:-1
    ].filter(v=>v!==-1);
    if(adj.length){
     regions[i]=adj[0];
     remaining--;
    }
   }
  }
 }
 return regions;
}

function countSolutions(regions, n, limit=2) {
 let count = 0;
 let cols = Array(n).fill(false);
 let regs = Array(n).fill(false);
 
 function backtrack(row, lastCol) {
  if (count >= limit) return;
  if (row === n) { count++; return; }
  for (let col = 0; col < n; col++) {
   if (cols[col] || regs[regions[row * n + col]]) continue;
   if (row > 0 && Math.abs(col - lastCol) <= 1) continue;
   
   cols[col] = true;
   regs[regions[row * n + col]] = true;
   backtrack(row + 1, col);
   cols[col] = false;
   regs[regions[row * n + col]] = false;
  }
 }
 backtrack(0, -2);
 return count;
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

function generatePuzzle(n, stage) {
 // نحاول 3000 مرة إيجاد لغز ينحل بالمنطق 100% بدون أي تدخل أو هدايا
 for (let attempt = 0; attempt < 3000; attempt++) {
  const solution = solutionFor(n);
  const regions = growLogicRegions(solution, n, stage);
  
  if (countSolutions(regions, n) === 1) {
   if (isLogicallySolvable(regions, n, [])) {
    return { n, solution, regions, givens: [] };
   }
  }
 }
 
 // خطة بديلة في حال فشل التوليد (نادرة جداً): نضع مفتاح الحل
 const solution = solutionFor(n);
 const regions = growLogicRegions(solution, n, stage);
 for (let r = 0; r < n; r++) {
   const c = solution[r];
   const idx = r * n + c;
   if (isLogicallySolvable(regions, n, [idx])) {
     return { n, solution, regions, givens: [{ row: r, col: c, index: idx }] };
   }
 }
 return { n, solution, regions, givens: [] };
}
