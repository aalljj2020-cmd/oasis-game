/* قواعد المراحل: الصعوبة وحجم اللوحة وعدد القلوب والمكافأة.
   مرحلة التحدي كل 10 مراحل (10، 20، 30...). */
"use strict";

const LEVELS={
 CYCLE:10,
 NORMAL_HEARTS:3,
 CHALLENGE_HEARTS:1,
 CHALLENGE_REWARD:6,   // تُضرب في مضاعف السلسلة
 // حجم اللوحة لكل مرحلة داخل الدورة (1 إلى 10). الدورة الأولى ثم الثانية ثم الثالثة وما بعدها
 SIZES:[
  [5,5,5,6,6,7,8,8,9,10],
  [6,6,6,7,7,8,9,9,10,10],
  [7,7,7,8,8,9,10,10,10,10]
 ]
};

function levelInfo(stage){
 const pos=(stage-1)%LEVELS.CYCLE;           // 0..9
 const cycle=Math.floor((stage-1)/LEVELS.CYCLE);
 const size=LEVELS.SIZES[Math.min(cycle,LEVELS.SIZES.length-1)][pos];
 const challenge=pos===LEVELS.CYCLE-1;
 const tier=challenge?"challenge":pos<3?"easy":pos<6?"medium":"hard";
 return{
  stage,size,tier,challenge,cycle,
  hearts:challenge?LEVELS.CHALLENGE_HEARTS:LEVELS.NORMAL_HEARTS
 };
}
