/* ملف التصميم: صور القنفذ وسرعة الحركة وألوان المناطق.
   عدّل هنا بدون ما تلمس القوانين. */
const COLORS=[
 "#E05252", "#F39C2B", "#E5C124", "#5BB35E", "#3F78C9",
 "#8D63C9", "#E36BA8", "#8D5E38", "#29A69A", "#D96B43"
];

const SKIN={
 idle:"assets/idle.png",
 happy:["assets/happy1.png","assets/happy2.png","assets/happy3.png","assets/happy4.png"],
 sad:["assets/sad1.png","assets/sad2.png","assets/sad3.png","assets/sad4.png"],
 frameMs:150,   // مدة كل فريم بالملّي ثانية
 loops:2        // كم مرة تتكرر الحركة ثم يرجع القنفذ ثابت
};
