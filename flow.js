let timer;
let minutes = 25;
let seconds = 0;
let isRunning = false;
let isBreak = false;

// Distraction counters
let tabSwitches = 0;
let idleWarnings = 0;
let sessionSaved = false;

// Auto-next session after break
let autoNextSession = true;

// Goals
const weeklyGoal = 5;
const dailyGoal = 3;

// Motivational quotes
const motivationalQuotes = [
  "Keep going! You’re doing great 💪",
  "Stay focused—every minute counts!",
  "One step closer to your goal!",
  "You can do it! Just a little more focus!",
  "Focus now, reward yourself later 🎯"
];

// DOM Elements
const timerDisplay = document.getElementById("timer");
const motivationDisplay = document.getElementById("motivation");
const statusText = document.getElementById("status");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const viewHistoryBtn = document.getElementById("viewHistoryBtn");
const applySettingsBtn = document.getElementById("applySettingsBtn");
const focusInput = document.getElementById("focusInput");
const breakInput = document.getElementById("breakInput");

let motivationInterval;

// ---------------- Timer Functions ----------------
function updateDisplay() {
  timerDisplay.textContent = `${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
}

function startTimer() {
  if (!isRunning) {
    isRunning = true;
    sessionSaved = false;
    statusText.textContent = isBreak ? "Break time! Relax." : "Focus time! Stay on task.";

    motivationInterval = setInterval(sendMotivation, 300000); // every 5 min

    timer = setInterval(() => {
      if (seconds === 0) {
        if (minutes === 0) {
          clearInterval(timer);
          clearInterval(motivationInterval);
          isRunning = false;
          if (!isBreak) { showSummary(); startBreak(); }
          else { showSummary(); }
          return;
        }
        minutes--; seconds = 59;
      } else seconds--;
      updateDisplay();
    },1000);
  }
}

function pauseTimer() {
  clearInterval(timer);
  clearInterval(motivationInterval);
  isRunning = false;
  statusText.textContent = "Paused.";
  motivationDisplay.textContent = "";
}

function resetTimer() {
  clearInterval(timer);
  clearInterval(motivationInterval);
  isRunning = false;
  minutes = parseInt(focusInput.value) || 25;
  seconds = 0;
  tabSwitches = 0;
  idleWarnings = 0;
  sessionSaved = false;
  isBreak = false;
  updateDisplay();
  statusText.textContent = "Ready to focus!";
  motivationDisplay.textContent = "";
}

function startBreak() {
  isBreak = true;
  minutes = parseInt(breakInput.value) || 5;
  seconds = 0;
  updateDisplay();
  notifyUser("☕ Break started! Relax for a while.");
  startTimer();
}

// ---------------- Motivation Functions ----------------
function sendMotivation() {
  if (isRunning && !isBreak) {
    const quote = motivationalQuotes[Math.floor(Math.random()*motivationalQuotes.length)];
    motivationDisplay.textContent = quote;
    notifyUser(quote);
  }
}

// ---------------- Session & Summary ----------------
function showSummary() {
  if (!sessionSaved) { 
    sessionSaved = true; 
    saveSession(); 
  }

  let tips = "";
  if (tabSwitches > 3) tips += "\n💡 Tip: Keep only one study tab open.";
  if (idleWarnings > 2) tips += "\n💡 Tip: Take a 5-min stretch break.";
  if (tabSwitches === 0 && idleWarnings === 0) tips += "\n🎉 Great job! Distraction-free session.";

  let summary = `⏰ ${isBreak ? "Break session complete!" : "Focus session complete!"}\n🔄 Tab switches: ${tabSwitches}\n💤 Idle warnings: ${idleWarnings}${tips}`;
  statusText.textContent = summary;
  motivationDisplay.textContent = summary;
  notifyUser(summary);

  updateDashboard();
  updateDailyGoal();

  // Automatically start next focus session if enabled and break just ended
  if (autoNextSession && isBreak) {
    isBreak = false;
    minutes = parseInt(focusInput.value) || 25;
    seconds = 0;
    tabSwitches = 0;
    idleWarnings = 0;
    updateDisplay();
    statusText.textContent = "✅ Break over! Starting next focus session...";
    setTimeout(startTimer, 2000); // 2-second pause before next session
  }
}

// ---------------- Save Session ----------------
function saveSession() {
  const history=JSON.parse(localStorage.getItem("focusflowHistory"))||[];
  const now=new Date();
  const session={
    date: now.toLocaleDateString(),
    time: now.toLocaleTimeString(),
    tabSwitches: tabSwitches||0,
    idleWarnings: idleWarnings||0,
    durationMinutes: parseInt(focusInput.value)||25
  };
  history.push(session);
  localStorage.setItem("focusflowHistory", JSON.stringify(history));
}

// ---------------- Notifications ----------------
function notifyUser(message) {
  if(Notification.permission==="granted") new Notification(message);
  else if(Notification.permission!=="denied")
    Notification.requestPermission().then(p=>{if(p==="granted") new Notification(message);});
}

// ---------------- Distraction Detection ----------------
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden && isRunning){ tabSwitches++; statusText.textContent="⚠️ You left the tab!"; }
  else if(!document.hidden && isRunning) statusText.textContent="✅ Back to focus!";
});

let idleTime=0;
function resetIdleTimer(){ idleTime=0; }
document.addEventListener("mousemove",resetIdleTimer);
document.addEventListener("keydown",resetIdleTimer);

setInterval(()=>{
  if(isRunning){
    idleTime++;
    if(idleTime>=30){
      idleWarnings++;
      statusText.textContent="⚠️ You were idle for 30s!";
      idleTime=0;
    }
  }
},1000);

// ---------------- Weekly & Daily Goals ----------------
function getWeeklyProgress(){
  const history=JSON.parse(localStorage.getItem("focusflowHistory"))||[];
  const now=new Date();
  let count=0;
  history.forEach(s=>{
    const d=new Date(`${s.date} ${s.time}`);
    if(d.getWeek()===now.getWeek() && d.getFullYear()===now.getFullYear()) count++;
  });
  return count;
}

function getDailyProgress(){
  const history=JSON.parse(localStorage.getItem("focusflowHistory"))||[];
  const today=new Date().toLocaleDateString();
  let count=0;
  history.forEach(s=>{if(s.date===today) count++;});
  return count;
}

Date.prototype.getWeek=function(){
  const d=new Date(this.getTime());
  d.setHours(0,0,0,0);
  d.setDate(d.getDate()+4-(d.getDay()||7));
  const yearStart=new Date(d.getFullYear(),0,1);
  return Math.ceil((((d-yearStart)/86400000)+1)/7);
}

// ---------------- Dashboard Update ----------------
function updateDashboard(){
  const history=JSON.parse(localStorage.getItem("focusflowHistory"))||[];
  const ctx=document.getElementById("progressChart").getContext("2d");
  const labels=history.map(s=>(s.date||"Unknown Date")+" "+(s.time||"Unknown Time"));
  const durations=history.map(s=>s.durationMinutes);
  const colors=history.map(s=>
    (s.tabSwitches===0 && s.idleWarnings===0)?'rgba(46,204,113,0.7)':
    (s.tabSwitches<=3 && s.idleWarnings<=2)?'rgba(241,196,15,0.7)':
    'rgba(231,76,60,0.7)'
  );
  if(window.focusChart) window.focusChart.destroy();
  window.focusChart=new Chart(ctx,{
    type:'bar',
    data:{labels,datasets:[{label:'Focus Session Quality',data:durations,backgroundColor:colors}]},
    options:{responsive:true,plugins:{legend:{display:false}}}
  });
}

// ---------------- Goals Update ----------------
function updateDailyGoal(){
  const dailyDone=getDailyProgress();
  const weeklyDone=getWeeklyProgress();
  const dailyFill=document.getElementById("dailyGoalFill");
  const weeklyFill=document.getElementById("weeklyGoalFill");
  const dailyText=document.getElementById("dailyGoalText");
  const weeklyText=document.getElementById("weeklyGoalText");

  dailyFill.style.width=`${Math.min(dailyDone/dailyGoal*100,100)}%`;
  weeklyFill.style.width=`${Math.min(weeklyDone/weeklyGoal*100,100)}%`;

  dailyText.textContent=`Daily Goal: ${dailyDone}/${dailyGoal} sessions`;
  weeklyText.textContent=`Weekly Goal: ${weeklyDone}/${weeklyGoal} sessions`;
}

// ---------------- Event Listeners ----------------
startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", pauseTimer);
resetBtn.addEventListener("click", resetTimer);
viewHistoryBtn.addEventListener("click",()=>{
  const history=JSON.parse(localStorage.getItem("focusflowHistory"))||[];
  if(history.length===0){ alert("No session history yet!"); return; }
  let text = "📊 Session History:\n";
  history.forEach((s, i) => { text += `${i+1}. ${s.date} ${s.time} - Tab: ${s.tabSwitches}, Idle: ${s.idleWarnings}\n`; });
  alert(text);
});

applySettingsBtn.addEventListener("click",()=>{
  minutes = parseInt(focusInput.value) || 25;
  seconds = 0;
  updateDisplay();
  statusText.textContent = "Settings applied!";
});

// ---------------- Initial Setup ----------------
minutes = parseInt(focusInput.value) || 25;
seconds = 0;
updateDisplay();
updateDashboard();
updateDailyGoal();
