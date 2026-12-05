/* عرض صور القنفذ وتحريكها (شكل فقط، ما فيه أي قانون) */
"use strict";
const Hedgehog=(()=>{
 let timer=null;
 const total=()=>SKIN.frameMs*SKIN.happy.length*SKIN.loops;
 [SKIN.idle,...SKIN.happy,...SKIN.sad].forEach(src=>{new Image().src=src;});

 function create(className){
  const img=document.createElement("img");
  img.className="hedgehog"+(className?" "+className:"");
  img.src=SKIN.idle; img.alt=""; img.draggable=false;
  return img;
 }
 const onBoard=()=>document.querySelectorAll("#board img.hedgehog");
 function stop(){
  clearTimeout(timer);
  document.querySelectorAll("#board .temp-hedgehog").forEach(e=>e.remove());
  onBoard().forEach(img=>img.src=SKIN.idle);
 }
 // يحرّك كل القنافذ المكتشفة. fallbackCell: يظهر فيه قنفذ مؤقت إذا ما فيه أي قنفذ مكتشف
 function play(mood,fallbackCell){
  stop();
  if(!onBoard().length&&fallbackCell){
   const temp=document.createElement("span");
   temp.className="mark temp-hedgehog";
   temp.append(create());
   fallbackCell.append(temp);
  }
  const frames=SKIN[mood], count=frames.length*SKIN.loops;
  let f=0;
  const step=()=>{
   if(f>=count){stop();return;}
   onBoard().forEach(img=>img.src=frames[f%frames.length]);
   f++;
   timer=setTimeout(step,SKIN.frameMs);
  };
  step();
 }
 return{create,play,stop,total};
})();
