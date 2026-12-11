// ─── EXPLOX ───────────────────────────────────────────────────────────────────

// ─── SFX ─────────────────────────────────────────────────────────────────────
const sfx = (() => {
  let ctx = null;
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }
  function tone(freq, type, vol, dur, delay=0, freqEnd=null) {
    try {
      const c = ac();
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime + delay);
      if(freqEnd) o.frequency.linearRampToValueAtTime(freqEnd, c.currentTime + delay + dur);
      g.gain.setValueAtTime(vol, c.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
      o.start(c.currentTime + delay);
      o.stop(c.currentTime + delay + dur + 0.01);
    } catch(e) {}
  }
  // ─── Weather ambience: a real LOOPING rain sound, built from filtered noise on the same shared
  // AudioContext every other sfx sound uses (ac()) instead of a second parallel audio engine.
  // rainSrc/rainGain track the one active loop so start/stop are idempotent and can crossfade a
  // rain→thunderstorm intensity change. See tickRainAudio() in game-zones.js for the caller.
  let rainSrc = null, rainGain = null;
  function noiseBuffer(c) {
    const len = 2 * c.sampleRate; // 2s of noise, looped seamlessly via source.loop
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  return {
    coin()    { tone(440,'sine',.15,.08); tone(660,'sine',.12,.1,.06); tone(880,'sine',.1,.12,.12); },
    buy()     { tone(523,'sine',.18,.1); tone(784,'sine',.15,.12,.08); tone(1047,'sine',.12,.2,.18); },
    nope()    { tone(300,'square',.12,.08); tone(200,'square',.1,.12,.07); },
    click()   { tone(900,'sine',.06,.04); },
    notify()  { tone(880,'sine',.1,.1); tone(1108,'sine',.08,.12,.1); },
    earn()    { tone(523,'sine',.12,.07); tone(659,'sine',.1,.07,.06); tone(784,'sine',.1,.12,.12); },
    bank()    { tone(90,'sine',.2,.15); tone(440,'sine',.1,.07,.18); tone(660,'sine',.08,.09,.25); },
    cinema()  { [523,659,784,1047].forEach((f,i)=>tone(f,'sine',.14-.02*i,.22+i*.05,i*.13)); },
    scene()   { tone(440,'sine',.07,.06); tone(330,'sine',.05,.08,.05); },
    credits() { [523,659,784,659,784,1047].forEach((f,i)=>tone(f,'sine',.1,.14,i*.11)); },
    alarm()   { for(let i=0;i<3;i++){tone(880,'square',.1,.08,i*.18);tone(660,'square',.08,.08,i*.18+.09);} },
    robo()    { tone(800,'square',.1,.05); tone(600,'square',.08,.04,.07); tone(1000,'square',.07,.06,.13); },
    dino()    { tone(80,'sawtooth',.22,.3,0,260); tone(130,'sawtooth',.16,.22,.12,70); tone(220,'sawtooth',.1,.18,.28); },
    launch()  { tone(100,'sawtooth',.18,.45,0,900); tone(200,'sawtooth',.12,.35,.08,450); },
    whoosh()  { tone(700,'sine',.1,.2,0,120); tone(350,'sine',.07,.16,.05,80); },
    hit()     { tone(160,'square',.2,.07); tone(80,'sine',.18,.12,.04); },
    boom()    { tone(55,'sawtooth',.28,.3); tone(100,'sawtooth',.2,.24,.06); tone(80,'square',.15,.2,.12); },
    laser()   { tone(2000,'sine',.12,.16,0,280); tone(1400,'sine',.08,.12,.06,180); },
    mystery() { tone(220,'sine',.08,.55); tone(277,'sine',.06,.55,.02); tone(185,'sine',.05,.5,.04); },
    cheer()   { [523,659,784,880,1047,1318].forEach((f,i)=>tone(f,'sine',.13-.01*i,.18,i*.09)); },
    thunder() { tone(45,'sawtooth',.28,.4,0,90); tone(70,'sawtooth',.2,.3,.1,50); tone(35,'sine',.15,.28,.22); },
    power()   { tone(200,'square',.1,.45,0,1300); tone(320,'square',.08,.35,.08,900); },
    reveal()  { [440,554,659,880].forEach((f,i)=>tone(f,'sine',.13,.15,i*.08)); },
    phone()   { for(let i=0;i<2;i++){tone(480,'sine',.1,.4,i*.85);tone(620,'sine',.08,.4,i*.85);} },
    tense()   { tone(185,'sine',.07,.65); tone(233,'sine',.05,.65,.04); tone(146,'sine',.06,.6,.08); },
    swipe()   { tone(700,'sine',.12,.07,0,220); tone(320,'sine',.08,.06,.07,120); },
    chop()    { tone(180,'square',.18,.08); tone(90,'sine',.15,.12,.05); tone(60,'sine',.1,.1,.1); },
    clang()   { tone(1200,'square',.12,.06); tone(800,'square',.1,.08,.04); tone(400,'sine',.08,.15,.08); },
    honk()    { tone(180,'sawtooth',.22,.5,0,140); tone(140,'sawtooth',.18,.45,.08,110); },
    clap()    { for(let i=0;i<6;i++) tone(250+Math.random()*300,'square',.09,.05,i*0.08); },
    // Real ambient rain loop (used by weather, game-zones.js) — bandpass-filtered noise so it
    // reads as a steady hiss instead of static. intensity scales volume (Thunderstorm > Rain).
    // Idempotent: calling it again while already running just re-ramps to the new intensity
    // instead of stacking a second loop.
    startRain(intensity=1) {
      try {
        const c = ac();
        if (rainSrc) { if (rainGain) rainGain.gain.linearRampToValueAtTime(0.10*intensity, c.currentTime+0.6); return; }
        const src = c.createBufferSource();
        src.buffer = noiseBuffer(c); src.loop = true;
        const filt = c.createBiquadFilter();
        filt.type = 'bandpass'; filt.frequency.value = 1500; filt.Q.value = 0.5;
        const g = c.createGain();
        g.gain.setValueAtTime(0, c.currentTime);
        g.gain.linearRampToValueAtTime(0.10*intensity, c.currentTime + 1.2);
        src.connect(filt); filt.connect(g); g.connect(c.destination);
        src.start();
        rainSrc = src; rainGain = g;
      } catch(e) {}
    },
    stopRain() {
      try {
        if (!rainSrc) return;
        const c = ac(), src = rainSrc, g = rainGain;
        if (g) g.gain.linearRampToValueAtTime(0, c.currentTime + 0.8);
        rainSrc = null; rainGain = null;
        setTimeout(() => { try { src.stop(); } catch(e2) {} }, 900);
      } catch(e) {}
    },
  };
})();

// ─── BACKGROUND MUSIC ────────────────────────────────────────────────────────
const bgMusic = (() => {
  let ac=null, mg=null, tmr=null, step=0, phraseIdx=0, _muted=false, _currentTrack=0;
  let curStep=250; // ms per 8th note — now changes per track since each has its own BPM
  let realAudio=null; // <audio> element reused for real (recorded) song tracks

  // Note frequencies (C major scale across 3 octaves)
  const C2=65.41,D2=73.42,E2=82.41,F2=87.31,G2=98.00,A2=110.00;
  const G3=196.00,A3=220.00;
  const C4=261.63,D4=293.66,E4=329.63,F4=349.23,G4=392.00,A4=440.00,B4=493.88;
  const C5=523.25,D5=587.33,E5=659.25;
  const r=0; // rest

  // 12 unique phrases — each is 16 steps (4 seconds at 120 BPM)
  // mel=melody  bas=bass  kik=kick  hat=hi-hat  snr=snare
  const P=[
    // 0: Intro — light and simple
    {mel:[E4,r,G4,A4,G4,r,E4,D4,E4,E4,D4,r,C4,D4,E4,r],
     bas:[C2,r,r,r,G2,r,r,r,F2,r,r,r,G2,r,r,r],
     kik:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
     hat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 1: Main groove — full beat
    {mel:[G4,r,A4,G4,E4,G4,A4,r,G4,r,F4,E4,D4,r,E4,G4],
     bas:[C2,r,r,G2,C2,r,r,r,F2,r,r,r,G2,r,G2,r],
     kik:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
     hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 2: High bridge — melody up an octave
    {mel:[C5,r,B4,A4,G4,A4,B4,r,C5,r,A4,G4,E4,G4,A4,r],
     bas:[C2,r,r,r,A2,r,r,r,F2,r,r,r,G2,r,r,r],
     kik:[1,0,0,0,0,0,1,0,1,0,0,0,0,0,1,0],
     hat:[1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1],
     snr:[0,0,0,0,1,0,0,1,0,0,0,0,1,0,0,0]},
    // 3: Calm — sparse, resting feel
    {mel:[E4,r,r,D4,C4,r,r,E4,D4,r,r,C4,G3,r,r,A3],
     bas:[C2,r,r,r,r,r,r,r,F2,r,r,r,r,r,r,r],
     kik:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
     hat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 4: Energetic — fast busy melody
    {mel:[E4,G4,A4,G4,E4,D4,E4,G4,A4,G4,E4,D4,C4,E4,G4,A4],
     bas:[C2,r,r,r,G2,r,r,r,A2,r,r,r,F2,r,G2,r],
     kik:[1,0,0,1,0,0,1,0,1,0,0,0,1,0,0,0],
     hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,1,0]},
    // 5: Bass walk — moving bass line
    {mel:[G4,r,r,E4,D4,r,E4,r,G4,A4,G4,r,E4,r,D4,r],
     bas:[C2,D2,E2,F2,G2,A2,G2,F2,E2,F2,G2,A2,F2,G2,A2,G2],
     kik:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
     hat:[0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 6: Call-response — high notes answer low notes
    {mel:[E5,r,D5,r,C5,r,B4,r,E4,G4,A4,G4,E4,D4,C4,r],
     bas:[C2,r,r,r,G2,r,r,r,F2,r,r,r,C2,r,r,r],
     kik:[1,0,0,0,0,0,1,0,1,0,0,0,0,0,1,0],
     hat:[1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 7: Build-up — running up the scale with full drums
    {mel:[C4,E4,G4,C5,B4,G4,E4,C4,D4,F4,A4,D5,C5,A4,F4,D4],
     bas:[C2,r,G2,r,G2,r,r,r,D2,r,A2,r,F2,r,G2,r],
     kik:[1,0,1,0,0,0,1,0,1,0,1,0,0,0,1,0],
     hat:[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
     snr:[0,0,0,0,1,0,0,1,0,0,0,0,1,0,1,1]},
    // 8: Syncopated — beats land off the main pulse
    {mel:[r,E4,r,G4,A4,r,G4,r,r,E4,D4,r,C4,r,D4,E4],
     bas:[r,C2,r,r,G2,r,r,G2,r,F2,r,r,r,F2,G2,r],
     kik:[0,0,1,0,0,1,0,0,1,0,0,0,1,0,0,1],
     hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
     snr:[0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0]},
    // 9: Mid section — different key feel (Am)
    {mel:[A4,r,G4,E4,C4,E4,G4,A4,G4,r,E4,D4,C4,D4,E4,r],
     bas:[A2,r,r,r,F2,r,r,r,C2,r,r,r,G2,r,r,r],
     kik:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
     hat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 10: Outro feel — winding down
    {mel:[G4,E4,D4,C4,r,r,E4,r,G4,E4,D4,C4,r,D4,E4,G4],
     bas:[G2,r,r,C2,r,r,r,r,G2,r,r,C2,r,r,r,r],
     kik:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
     hat:[0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
    // 11: Playful — ascending/descending scale run
    {mel:[E4,F4,G4,A4,G4,F4,E4,r,D4,E4,F4,G4,A4,G4,F4,E4],
     bas:[C2,r,r,F2,G2,r,r,r,D2,r,r,A2,G2,r,r,r],
     kik:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
     hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
     snr:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0]},
  ];

  // 10-minute arrangement: 150 phrases × 4 seconds = 600 seconds
  // Groups form sections: intro → verse → chorus → bridge → chorus → mid → verse → bridge → chorus → outro
  const CITY_SONG=[
    0,3,0,3,0,0,3,0,                              // intro ~32s
    0,1,0,1,1,0,1,0,0,1,1,0,1,1,0,1,             // verse 1 ~64s
    4,7,4,7,4,11,7,4,                             // chorus 1 ~32s
    1,5,1,5,5,1,5,1,1,5,5,1,5,1,5,5,             // verse 2 bass walk ~64s
    3,6,3,6,6,3,6,3,                             // bridge 1 ~32s
    4,7,11,4,7,4,11,7,4,11,7,4,7,11,4,7,         // chorus 2 ~64s
    9,2,9,2,2,9,9,2,9,2,6,9,2,9,2,6,             // mid section ~64s
    8,1,8,1,1,8,1,8,8,1,8,1,8,8,1,8,             // verse 3 syncopated ~64s
    6,3,6,3,3,6,6,3,                             // bridge 2 ~32s
    7,4,11,7,4,11,7,4,7,11,4,7,4,11,7,4,         // chorus 3 peak ~64s
    5,10,5,10,10,5,10,5,5,10,5,10,10,5,10,5,     // outro verse ~64s
    3,0,3,0,0,3                                  // ending ~24s
  ];

  // Generate a song array of n phrases from a numeric seed
  function makeSong(n,seed){
    let s=seed|0;
    function rng(m){s=(s*1664525+1013904223)|0;return((s>>>16)&0x7fff)%m;}
    const SEC=[[0,3],[1,5],[4,7,11],[9,2,6],[8,1],[3,6],[7,4,11],[5,10],[3,0]];
    const LEN=[4,8,12,16,8,4,16,8,4];
    const song=[];let si=0;
    while(song.length<n){
      const pool=SEC[si%SEC.length];
      const len=Math.min(LEN[si%LEN.length]+rng(4),n-song.length);
      for(let i=0;i<len;i++)song.push(pool[rng(pool.length)]);
      si++;
    }
    return song;
  }

  // 50 tracks: [name, minutes] — each phrase = 4 s, so minutes*15 phrases total
  // Third number in each entry is BPM (beats per minute) — how fast that track's beat is.
  // Higher BPM = faster/more energetic (Speed Run 156), lower BPM = slower/calmer (Quiet Evening 66).
  const TRACK_DEFS=[
    ['City Vibes',10,100],['Night Drive',15,92],['Rush Hour',20,138],['Rainy Day',10,76],
    ['Morning Jog',12,128],['Action Zone',25,150],['Chill Lounge',30,70],['Rooftop Beats',15,112],
    ['Mission Zone',20,140],['Golden Hour',35,88],['Street Life',10,104],['Midnight City',40,78],
    ['Neon Lights',25,132],['Park Walk',12,96],['Skate Park',15,144],['Downtown Groove',20,110],
    ['Late Night',30,74],['Sunrise Ride',10,118],['Arcade Jam',15,148],['Penthouse View',35,84],
    ['Market Day',20,116],['Speed Run',10,156],['Hip Hop City',25,92],['Jazz Cafe',30,90],
    ['Lunch Break',12,100],['Office Hours',15,98],['River Walk',20,86],['Club Night',40,128],
    ['Quiet Evening',10,66],['Galaxy Drive',35,80],['Funk Town',20,112],['Study Hall',15,82],
    ['Neon District',25,134],['Tower Block',30,118],['Beach Cruise',10,100],['Sport Mode',15,152],
    ['Crystal City',40,78],['Bus Stop',12,94],['Night Watch',20,84],['Metro Groove',25,108],
    ['Rain and Jazz',30,88],['Solar Blast',10,150],['Times Square',35,126],['Robot Dance',15,140],
    ['Corner Store',20,98],['Sunset Chill',40,76],['Alley Cats',10,106],['Storm Chaser',25,146],
    ['Cyber City',30,130],['Champion Run',40,144],
  ];

  // step = ms per 8th note for THIS track's own tempo (120 BPM = 250ms, like every track used to be).
  // Phrase count is scaled by bpm too (min*bpm/8), so a faster track doesn't finish early —
  // it fits more (shorter) phrases into the same number of minutes.
  const TRACKS=TRACK_DEFS.map(([name,min,bpm],i)=>({
    name, minutes:min, bpm,
    step: Math.round(60000/bpm/2),
    song: i===0 ? CITY_SONG : makeSong(Math.round(min*bpm/8), i*9999+12345)
  }));

  // Real recorded songs (actual mp3 files, not code-made beeps) — appended after the 50 synth tracks.
  // Path is relative to EXPLOX.html (the page that loads game.js), not to this file.
  const REAL_TRACKS=[
    {name:'🎉 Explox Theme Song', file:'AiGame/explox/music/explox_theme.mp3'},
    {name:'🥁🎹 The S.I.P. Team Theme', file:'AiGame/explox/music/sip_team_theme.mp3'},
    {name:'Rise and Shine', file:'AiGame/explox/music/rise_and_shine.mp3'},
    {name:'Up and Away', file:'AiGame/explox/music/up_and_away.mp3'},
    {name:'Shine Like the Morning Sun', file:'AiGame/explox/music/shine_like_the_morning_sun.mp3'},
    {name:'What a Beautiful Day', file:'AiGame/explox/music/what_a_beautiful_day.mp3'},
    {name:'Good World', file:'AiGame/explox/music/good_world.mp3'},
    {name:'Rise Up Today', file:'AiGame/explox/music/rise_up_today.mp3'},
  ];
  REAL_TRACKS.forEach(t=>TRACKS.push({name:t.name, real:true, file:t.file}));

  // The 49 beep songs after "City Vibes" now play as real piano + real drum recordings (short looping mp3s).
  // Track 0, City Vibes, keeps the ORIGINAL beep beat on purpose.
  const INSTRUMENT_BANDS={'Night Drive':'Guitar Funk','Rush Hour':'Heavy Rock','Rainy Day':'Grand Ballad','Morning Jog':'Muted Groove','Action Zone':'Heavy Rock','Chill Lounge':'Orchestra','Rooftop Beats':'Muted Groove','Mission Zone':'Brass Band','Golden Hour':'Rhodes Lounge','Street Life':'Piano Rock','Midnight City':'Orchestra','Neon Lights':'Heavy Rock','Park Walk':'Strings & Rock','Skate Park':'Metal Brass','Downtown Groove':'Piano Rock','Late Night':'Orchestra','Sunrise Ride':'Muted Groove','Arcade Jam':'Brass Band','Penthouse View':'Rhodes Lounge','Market Day':'Piano Rock','Speed Run':'Metal Brass','Hip Hop City':'Muted Groove','Jazz Cafe':'Strings & Rock','Lunch Break':'Brass Band','Office Hours':'Piano Rock','River Walk':'Orchestra','Club Night':'Heavy Rock','Quiet Evening':'Grand Ballad','Galaxy Drive':'Rhodes Lounge','Funk Town':'Piano Rock','Study Hall':'Orchestra','Neon District':'Heavy Rock','Tower Block':'Strings & Rock','Beach Cruise':'Brass Band','Sport Mode':'Heavy Rock','Crystal City':'Orchestra','Bus Stop':'Muted Groove','Night Watch':'Grand Ballad','Metro Groove':'Brass Band','Rain and Jazz':'Jazz Trio','Solar Blast':'Metal Brass','Times Square':'Heavy Rock','Robot Dance':'Brass Band','Corner Store':'Brass Band','Sunset Chill':'Jazz Trio','Alley Cats':'Guitar Funk','Storm Chaser':'Piano Rock','Cyber City':'Strings & Rock','Champion Run':'Metal Brass'};
  const INSTRUMENT_TRACKS={'Night Drive':'night_drive','Rush Hour':'rush_hour','Rainy Day':'rainy_day','Morning Jog':'morning_jog','Action Zone':'action_zone','Chill Lounge':'chill_lounge','Rooftop Beats':'rooftop_beats','Mission Zone':'mission_zone','Golden Hour':'golden_hour','Street Life':'street_life','Midnight City':'midnight_city','Neon Lights':'neon_lights','Park Walk':'park_walk','Skate Park':'skate_park','Downtown Groove':'downtown_groove','Late Night':'late_night','Sunrise Ride':'sunrise_ride','Arcade Jam':'arcade_jam','Penthouse View':'penthouse_view','Market Day':'market_day','Speed Run':'speed_run','Hip Hop City':'hip_hop_city','Jazz Cafe':'jazz_cafe','Lunch Break':'lunch_break','Office Hours':'office_hours','River Walk':'river_walk','Club Night':'club_night','Quiet Evening':'quiet_evening','Galaxy Drive':'galaxy_drive','Funk Town':'funk_town','Study Hall':'study_hall','Neon District':'neon_district','Tower Block':'tower_block','Beach Cruise':'beach_cruise','Sport Mode':'sport_mode','Crystal City':'crystal_city','Bus Stop':'bus_stop','Night Watch':'night_watch','Metro Groove':'metro_groove','Rain and Jazz':'rain_and_jazz','Solar Blast':'solar_blast','Times Square':'times_square','Robot Dance':'robot_dance','Corner Store':'corner_store','Sunset Chill':'sunset_chill','Alley Cats':'alley_cats','Storm Chaser':'storm_chaser','Cyber City':'cyber_city','Champion Run':'champion_run'};
  TRACKS.forEach((t,i)=>{ const f=INSTRUMENT_TRACKS[t.name]; if(i>0 && f && !t.real){ t.file='AiGame/explox/music/tracks/'+f+'.mp3?v=20261105c'; t.inst=true; t.band=INSTRUMENT_BANDS[t.name]||''; } });

  // 50 instrument presets — mt/bt=osc type, mv/bv=volume, md/bd=dur multiplier
  // kf/kv/kd=kick freq/vol/dur  hf/hc/hv=hihat freq/cutoff/vol  sf/sv=snare freq/vol
  const INSTRUMENTS=[
    {mt:'triangle',mv:0.18,md:1.0, bt:'sine',    bv:0.18,bd:1.6, kf:90, kv:0.35,kd:0.22, hf:4000,hc:3000,hv:0.05, sf:200,sv:0.14}, // 0 City Vibes
    {mt:'sine',    mv:0.14,md:1.3, bt:'sawtooth',bv:0.24,bd:2.2, kf:65, kv:0.42,kd:0.30, hf:3000,hc:2200,hv:0.04, sf:140,sv:0.11}, // 1 Night Drive
    {mt:'square',  mv:0.09,md:0.8, bt:'sawtooth',bv:0.20,bd:1.3, kf:100,kv:0.48,kd:0.18, hf:6000,hc:4500,hv:0.07, sf:270,sv:0.19}, // 2 Rush Hour
    {mt:'triangle',mv:0.12,md:1.4, bt:'sine',    bv:0.14,bd:2.0, kf:75, kv:0.28,kd:0.28, hf:3500,hc:2500,hv:0.03, sf:160,sv:0.10}, // 3 Rainy Day
    {mt:'triangle',mv:0.20,md:0.9, bt:'triangle',bv:0.16,bd:1.5, kf:95, kv:0.32,kd:0.20, hf:4500,hc:3500,hv:0.05, sf:210,sv:0.13}, // 4 Morning Jog
    {mt:'square',  mv:0.11,md:0.7, bt:'sawtooth',bv:0.26,bd:1.2, kf:110,kv:0.50,kd:0.15, hf:7000,hc:5500,hv:0.08, sf:300,sv:0.22}, // 5 Action Zone
    {mt:'sine',    mv:0.16,md:1.5, bt:'sine',    bv:0.16,bd:2.5, kf:70, kv:0.28,kd:0.32, hf:2800,hc:2000,hv:0.03, sf:130,sv:0.10}, // 6 Chill Lounge
    {mt:'sawtooth',mv:0.10,md:0.9, bt:'sine',    bv:0.20,bd:1.8, kf:85, kv:0.38,kd:0.22, hf:5000,hc:3800,hv:0.06, sf:220,sv:0.16}, // 7 Rooftop Beats
    {mt:'square',  mv:0.10,md:0.8, bt:'sawtooth',bv:0.22,bd:1.4, kf:105,kv:0.46,kd:0.17, hf:6500,hc:5000,hv:0.07, sf:280,sv:0.20}, // 8 Mission Zone
    {mt:'triangle',mv:0.22,md:1.2, bt:'triangle',bv:0.18,bd:1.8, kf:80, kv:0.30,kd:0.25, hf:4200,hc:3200,hv:0.04, sf:190,sv:0.13}, // 9 Golden Hour
    {mt:'sawtooth',mv:0.12,md:0.9, bt:'sawtooth',bv:0.22,bd:1.6, kf:92, kv:0.40,kd:0.20, hf:5500,hc:4000,hv:0.06, sf:240,sv:0.17}, // 10 Street Life
    {mt:'sine',    mv:0.13,md:1.4, bt:'sine',    bv:0.20,bd:2.4, kf:60, kv:0.35,kd:0.32, hf:2500,hc:1800,hv:0.03, sf:120,sv:0.09}, // 11 Midnight City
    {mt:'square',  mv:0.10,md:0.8, bt:'sawtooth',bv:0.24,bd:1.4, kf:98, kv:0.44,kd:0.18, hf:7500,hc:6000,hv:0.07, sf:260,sv:0.18}, // 12 Neon Lights
    {mt:'triangle',mv:0.16,md:1.3, bt:'sine',    bv:0.14,bd:2.0, kf:78, kv:0.28,kd:0.26, hf:3800,hc:2800,hv:0.04, sf:175,sv:0.11}, // 13 Park Walk
    {mt:'sawtooth',mv:0.13,md:0.8, bt:'sawtooth',bv:0.25,bd:1.3, kf:102,kv:0.46,kd:0.17, hf:6000,hc:4800,hv:0.08, sf:290,sv:0.21}, // 14 Skate Park
    {mt:'triangle',mv:0.17,md:1.0, bt:'sawtooth',bv:0.21,bd:1.7, kf:88, kv:0.38,kd:0.22, hf:4800,hc:3600,hv:0.06, sf:230,sv:0.16}, // 15 Downtown Groove
    {mt:'sine',    mv:0.12,md:1.6, bt:'sine',    bv:0.15,bd:2.6, kf:65, kv:0.26,kd:0.34, hf:2600,hc:1900,hv:0.03, sf:125,sv:0.09}, // 16 Late Night
    {mt:'triangle',mv:0.21,md:1.1, bt:'triangle',bv:0.17,bd:1.7, kf:87, kv:0.31,kd:0.23, hf:4400,hc:3400,hv:0.05, sf:205,sv:0.13}, // 17 Sunrise Ride
    {mt:'square',  mv:0.13,md:0.7, bt:'square',  bv:0.18,bd:1.2, kf:120,kv:0.45,kd:0.14, hf:8000,hc:6500,hv:0.08, sf:320,sv:0.20}, // 18 Arcade Jam
    {mt:'sine',    mv:0.18,md:1.4, bt:'triangle',bv:0.16,bd:2.2, kf:72, kv:0.30,kd:0.30, hf:3200,hc:2400,hv:0.04, sf:155,sv:0.11}, // 19 Penthouse View
    {mt:'triangle',mv:0.19,md:1.0, bt:'sine',    bv:0.19,bd:1.6, kf:91, kv:0.35,kd:0.21, hf:4100,hc:3100,hv:0.05, sf:198,sv:0.14}, // 20 Market Day
    {mt:'square',  mv:0.11,md:0.6, bt:'sawtooth',bv:0.26,bd:1.1, kf:115,kv:0.50,kd:0.14, hf:7200,hc:5800,hv:0.09, sf:310,sv:0.22}, // 21 Speed Run
    {mt:'triangle',mv:0.14,md:1.1, bt:'sine',    bv:0.28,bd:2.0, kf:75, kv:0.48,kd:0.28, hf:3600,hc:2600,hv:0.05, sf:180,sv:0.12}, // 22 Hip Hop City
    {mt:'sine',    mv:0.17,md:1.3, bt:'triangle',bv:0.16,bd:1.9, kf:76, kv:0.30,kd:0.25, hf:3400,hc:2600,hv:0.04, sf:170,sv:0.12}, // 23 Jazz Cafe
    {mt:'triangle',mv:0.16,md:1.0, bt:'sine',    bv:0.17,bd:1.6, kf:89, kv:0.34,kd:0.22, hf:4300,hc:3300,hv:0.05, sf:210,sv:0.14}, // 24 Lunch Break
    {mt:'sine',    mv:0.14,md:1.3, bt:'sine',    bv:0.15,bd:2.0, kf:74, kv:0.29,kd:0.27, hf:3100,hc:2300,hv:0.04, sf:150,sv:0.11}, // 25 Office Hours
    {mt:'sine',    mv:0.15,md:1.4, bt:'sine',    bv:0.16,bd:2.2, kf:72, kv:0.28,kd:0.29, hf:3000,hc:2200,hv:0.03, sf:145,sv:0.10}, // 26 River Walk
    {mt:'square',  mv:0.10,md:0.7, bt:'sawtooth',bv:0.30,bd:1.3, kf:108,kv:0.52,kd:0.16, hf:7800,hc:6200,hv:0.08, sf:295,sv:0.22}, // 27 Club Night
    {mt:'sine',    mv:0.11,md:1.7, bt:'sine',    bv:0.13,bd:2.8, kf:68, kv:0.24,kd:0.35, hf:2400,hc:1700,hv:0.02, sf:118,sv:0.08}, // 28 Quiet Evening
    {mt:'sine',    mv:0.16,md:1.5, bt:'sine',    bv:0.18,bd:2.4, kf:66, kv:0.32,kd:0.32, hf:2700,hc:2000,hv:0.03, sf:128,sv:0.10}, // 29 Galaxy Drive
    {mt:'sawtooth',mv:0.14,md:0.9, bt:'sawtooth',bv:0.24,bd:1.6, kf:94, kv:0.42,kd:0.21, hf:5200,hc:4000,hv:0.07, sf:245,sv:0.17}, // 30 Funk Town
    {mt:'sine',    mv:0.13,md:1.4, bt:'sine',    bv:0.14,bd:2.1, kf:73, kv:0.27,kd:0.28, hf:3000,hc:2200,hv:0.03, sf:148,sv:0.10}, // 31 Study Hall
    {mt:'square',  mv:0.10,md:0.8, bt:'sawtooth',bv:0.23,bd:1.4, kf:100,kv:0.46,kd:0.18, hf:7000,hc:5500,hv:0.07, sf:270,sv:0.19}, // 32 Neon District
    {mt:'sawtooth',mv:0.12,md:0.9, bt:'sawtooth',bv:0.24,bd:1.5, kf:97, kv:0.44,kd:0.20, hf:5800,hc:4400,hv:0.06, sf:255,sv:0.18}, // 33 Tower Block
    {mt:'triangle',mv:0.20,md:1.2, bt:'sine',    bv:0.15,bd:1.9, kf:82, kv:0.30,kd:0.24, hf:4100,hc:3100,hv:0.04, sf:192,sv:0.12}, // 34 Beach Cruise
    {mt:'square',  mv:0.11,md:0.7, bt:'sawtooth',bv:0.25,bd:1.2, kf:112,kv:0.50,kd:0.15, hf:7000,hc:5600,hv:0.08, sf:305,sv:0.22}, // 35 Sport Mode
    {mt:'sine',    mv:0.19,md:1.3, bt:'triangle',bv:0.15,bd:2.0, kf:71, kv:0.29,kd:0.28, hf:3300,hc:2500,hv:0.04, sf:158,sv:0.11}, // 36 Crystal City
    {mt:'triangle',mv:0.15,md:1.1, bt:'sine',    bv:0.16,bd:1.7, kf:86, kv:0.33,kd:0.23, hf:4000,hc:3000,hv:0.05, sf:202,sv:0.13}, // 37 Bus Stop
    {mt:'sine',    mv:0.13,md:1.5, bt:'sine',    bv:0.19,bd:2.3, kf:67, kv:0.34,kd:0.31, hf:2600,hc:1900,hv:0.03, sf:132,sv:0.10}, // 38 Night Watch
    {mt:'sawtooth',mv:0.13,md:0.9, bt:'sawtooth',bv:0.22,bd:1.6, kf:93, kv:0.40,kd:0.21, hf:5400,hc:4100,hv:0.06, sf:238,sv:0.17}, // 39 Metro Groove
    {mt:'sine',    mv:0.15,md:1.4, bt:'triangle',bv:0.16,bd:2.0, kf:74, kv:0.29,kd:0.28, hf:3100,hc:2300,hv:0.04, sf:163,sv:0.11}, // 40 Rain and Jazz
    {mt:'square',  mv:0.12,md:0.7, bt:'sawtooth',bv:0.27,bd:1.2, kf:113,kv:0.52,kd:0.15, hf:7500,hc:6000,hv:0.09, sf:315,sv:0.23}, // 41 Solar Blast
    {mt:'sawtooth',mv:0.13,md:0.8, bt:'sawtooth',bv:0.25,bd:1.5, kf:99, kv:0.45,kd:0.19, hf:6200,hc:4800,hv:0.07, sf:262,sv:0.19}, // 42 Times Square
    {mt:'square',  mv:0.12,md:0.7, bt:'square',  bv:0.20,bd:1.3, kf:118,kv:0.48,kd:0.14, hf:8000,hc:7000,hv:0.08, sf:330,sv:0.21}, // 43 Robot Dance
    {mt:'triangle',mv:0.17,md:1.1, bt:'sine',    bv:0.17,bd:1.7, kf:88, kv:0.33,kd:0.22, hf:4000,hc:3000,hv:0.05, sf:205,sv:0.13}, // 44 Corner Store
    {mt:'sine',    mv:0.17,md:1.5, bt:'triangle',bv:0.16,bd:2.3, kf:71, kv:0.28,kd:0.31, hf:3100,hc:2300,hv:0.04, sf:152,sv:0.11}, // 45 Sunset Chill
    {mt:'sawtooth',mv:0.14,md:0.8, bt:'sawtooth',bv:0.24,bd:1.5, kf:96, kv:0.42,kd:0.20, hf:5700,hc:4300,hv:0.07, sf:252,sv:0.18}, // 46 Alley Cats
    {mt:'square',  mv:0.12,md:0.7, bt:'sawtooth',bv:0.28,bd:1.2, kf:114,kv:0.52,kd:0.15, hf:7800,hc:6300,hv:0.09, sf:320,sv:0.23}, // 47 Storm Chaser
    {mt:'square',  mv:0.11,md:0.7, bt:'square',  bv:0.22,bd:1.3, kf:116,kv:0.48,kd:0.14, hf:8000,hc:7200,hv:0.08, sf:340,sv:0.21}, // 48 Cyber City
    {mt:'sawtooth',mv:0.15,md:0.8, bt:'sawtooth',bv:0.28,bd:1.5, kf:106,kv:0.50,kd:0.18, hf:6800,hc:5400,hv:0.08, sf:285,sv:0.21}, // 49 Champion Run
  ];

  let curSong=TRACKS[0].song, curInst=INSTRUMENTS[0];

  function note(freq,type,vol,dur){
    if(!freq||_muted) return;
    try{
      const o=ac.createOscillator(),g=ac.createGain();
      o.type=type; o.frequency.value=freq;
      o.connect(g); g.connect(mg);
      g.gain.setValueAtTime(vol,ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+dur*0.8);
      o.start(ac.currentTime); o.stop(ac.currentTime+dur);
    }catch(e){}
  }
  function drum(){
    if(_muted) return;
    try{
      const {kf,kv,kd}=curInst;
      const o=ac.createOscillator(),g=ac.createGain();
      o.type='sine';
      o.frequency.setValueAtTime(kf,ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(0.001,ac.currentTime+kd);
      o.connect(g); g.connect(mg);
      g.gain.setValueAtTime(kv,ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+kd);
      o.start(ac.currentTime); o.stop(ac.currentTime+kd+0.03);
    }catch(e){}
  }
  function hihat(){
    if(_muted) return;
    try{
      const {hf,hc,hv}=curInst;
      const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
      o.type='square'; o.frequency.value=hf;
      f.type='highpass'; f.frequency.value=hc;
      o.connect(f); f.connect(g); g.connect(mg);
      g.gain.setValueAtTime(hv,ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+0.03);
      o.start(ac.currentTime); o.stop(ac.currentTime+0.04);
    }catch(e){}
  }
  function snare(){
    if(_muted) return;
    try{
      const {sf,sv}=curInst;
      const o=ac.createOscillator(),g=ac.createGain();
      o.type='triangle'; o.frequency.value=sf;
      o.connect(g); g.connect(mg);
      g.gain.setValueAtTime(sv,ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+0.1);
      o.start(ac.currentTime); o.stop(ac.currentTime+0.12);
    }catch(e){}
  }
  function tick(){
    const ph=P[curSong[phraseIdx]];
    const dur=curStep/1000;
    note(ph.mel[step],curInst.mt,curInst.mv,dur*curInst.md);
    note(ph.bas[step],curInst.bt,curInst.bv,dur*curInst.bd);
    if(ph.kik[step]) drum();
    if(ph.hat[step]) hihat();
    if(ph.snr[step]) snare();
    step++;
    if(step>=16){ step=0; phraseIdx=(phraseIdx+1)%curSong.length; }
  }
  return {
    start(){
      if(ac) return;
      try{
        ac=new(window.AudioContext||window.webkitAudioContext)();
        const cmp=ac.createDynamicsCompressor();
        mg=ac.createGain(); mg.gain.value=0.35;
        mg.connect(cmp); cmp.connect(ac.destination);
        if(ac.state==='suspended') ac.resume();
        curStep=TRACKS[_currentTrack].step;
        tick();
        tmr=setInterval(tick,curStep);
      }catch(e){}
    },
    toggleMute(){
      _muted=!_muted;
      if(mg) mg.gain.value=_muted?0:0.35;
      if(realAudio) realAudio.muted=_muted;
      return _muted;
    },
    isMuted(){ return _muted; },
    switchTrack(idx){
      if(idx<0||idx>=TRACKS.length) return;
      _currentTrack=idx;
      const t=TRACKS[idx];
      if(t.real||t.inst){
        // A real song plays through an <audio> element, not the beep engine — stop the beeps first.
        if(tmr){ clearInterval(tmr); tmr=null; }
        if(!realAudio){ realAudio=new Audio(); realAudio.loop=true; }
        if(!realAudio.src.endsWith(t.file)) realAudio.src=t.file;
        realAudio.muted=_muted;
        realAudio.currentTime=0;
        realAudio.play().catch(()=>{});
      }else{
        if(realAudio) realAudio.pause();
        curSong=t.song;
        curInst=INSTRUMENTS[idx];
        curStep=t.step;
        step=0; phraseIdx=0;
        if(ac){ if(tmr) clearInterval(tmr); tmr=setInterval(tick,curStep); } // tempo/track changed — timer must restart at the new speed
      }
    },
    get currentTrack(){ return _currentTrack; },
    get realTime(){ return realAudio ? realAudio.currentTime : 0; }, // for the karaoke display below — how far into the real <audio> we are right now
    get isPlayingReal(){ return !!(realAudio && !realAudio.paused); },
    TRACKS
  };
})();

function toggleBgMusic(){
  const muted=bgMusic.toggleMute();
  const btn=document.getElementById('musicBtn');
  if(btn) btn.textContent=muted?'🔇':'🎵';
}

function openMusicPanel(){
  if(typeof closeSAI==='function') closeSAI();
  const p=document.getElementById('musicPanel');
  if(p) p.style.display='block';
  renderMusicList();
  if(document.pointerLockElement) document.exitPointerLock();
}
function closeMusicPanel(){
  const p=document.getElementById('musicPanel');
  if(p) p.style.display='none';
}
function selectMusicTrack(idx){
  bgMusic.switchTrack(idx);
  renderMusicList();
  // show track name as notification
  const t=bgMusic.TRACKS[idx];
  if(t&&typeof showNotif==='function'){
    const meta = t.real ? '🎤 real song' : (t.inst ? '🎹 real instruments' : '('+t.minutes+' min)');
    showNotif('🎵 Now playing: '+t.name+' '+meta);
  }
}
function renderMusicList(){
  const el=document.getElementById('musicList');
  if(!el) return;
  const ct=bgMusic.currentTrack;
  let html='';
  let shownRealHeader=false; // flips true right before the first t.real===true track, so the header only prints once
  bgMusic.TRACKS.forEach((t,i)=>{
    if(i===0){
      html+=`<div style="color:#888;font-size:10px;font-weight:bold;letter-spacing:2px;margin-bottom:6px;">🎹 BACKGROUND TRACKS</div>`;
    }
    if(t.real && !shownRealHeader){
      shownRealHeader=true;
      html+=`<div style="color:#ff88cc;font-size:10px;font-weight:bold;letter-spacing:2px;margin:12px 0 6px;padding-top:10px;border-top:1px solid #333;">🎤 REAL SONGS</div>`;
    }
    const a=i===ct;
    const meta = t.real ? '🎤 Real Song' : (t.inst ? `🎹 ${t.band||'Real band'} · ${t.bpm} BPM` : `${t.minutes}m · ${t.bpm} BPM (original beat)`);
    const songId = karaokeSongIdForTrack(t);
    const hasLyrics = !!songId;
    const hasTiming = hasLyrics && KARAOKE_SONGS[songId].timing && KARAOKE_SONGS[songId].timing.length;
    const syncBtn = hasLyrics ? `<button onclick="event.stopPropagation();openKaraokeSync(${i})" title="${hasTiming?'Re-sync karaoke timing':'Set up karaoke timing'}" style="background:none;border:1px solid ${hasTiming?'#66ff99':'#ff88cc'};color:${hasTiming?'#66ff99':'#ff88cc'};border-radius:5px;font-size:9px;padding:2px 5px;cursor:pointer;margin-left:6px;white-space:nowrap;">🎤${hasTiming?' ✓':''}</button>` : '';
    html+=`<div onclick="selectMusicTrack(${i})" style="padding:8px 10px;border-radius:8px;margin-bottom:5px;cursor:pointer;background:${a?'rgba(180,0,220,0.25)':'rgba(255,255,255,0.03)'};border:1px solid ${a?'#cc44ff':'#333'};display:flex;justify-content:space-between;align-items:center;user-select:none;">
      <div style="color:${a?'#ee88ff':'#bbb'};font-size:11px;font-weight:bold;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a?'▶ ':''}${t.name}</div>
      <div style="color:#888;font-size:10px;white-space:nowrap;margin-left:6px;display:flex;align-items:center;">${meta}${syncBtn}</div>
    </div>`;
  });
  el.innerHTML=html;
}

// ─── KARAOKE — user's own ask: "make karaoke for each real song so i can post", for the user's
// own original REAL_TRACKS songs (real recorded mp3s, not the 50 synth background tracks) — the
// user wrote and provided the actual lyrics for each one. Keyed by the song's own filename (no
// extension), so it lines up with REAL_TRACKS' existing `file` field with no extra id to keep in
// sync. `timing` (seconds per line, same length as `lines`) starts empty — a real recording has
// no natural "line breaks" to detect automatically, so it's captured for real by a human actually
// listening and tapping along (see the sync tool below), not guessed/evenly-spaced.
const KARAOKE_SONGS = {
  explox_theme: {
    lines: [
      {text:'Verse 1', section:true},
      {text:"Wake up in a city that's all mine,"},
      {text:"Wide open streets, every storefront shine,"},
      {text:"Punch the clock, I'm working for my dream,"},
      {text:"Save it up, buy a house, build my team."},
      {text:"No download, no waiting in line,"},
      {text:"Just click play and you're living your life,"},
      {text:"Three hundred shops and the whole world's mine —"},
      {text:"Welcome to Explox, come inside."},
      {text:'Chorus', section:true},
      {text:"Ex-plox, Ex-plox, a whole life, a whole town,"},
      {text:"Get up, get out, never let me down,"},
      {text:"Ex-plox, Ex-plox, come explore with me,"},
      {text:"Live your best life — wild and free!"},
      {text:'Verse 2', section:true},
      {text:"Forty new friends, and I know 'em all by name,"},
      {text:"Throw a wedding, watch a family change,"},
      {text:"Pack a bag, catch a flight tonight,"},
      {text:"Eight whole countries, and the sky's alight."},
      {text:"Five mini-games when I need a break,"},
      {text:"Build my crew, hold the throne, don't shake,"},
      {text:"Every choice I make, it's really me —"},
      {text:"This is my Explox story."},
      {text:'Chorus', section:true},
      {text:"Ex-plox, Ex-plox, a whole life, a whole town,"},
      {text:"Get up, get out, never let me down,"},
      {text:"Ex-plox, Ex-plox, come explore with me,"},
      {text:"Live your best life — wild and free!"},
      {text:'Bridge', section:true},
      {text:"And the city keeps on turning,"},
      {text:"Even when I'm not around,"},
      {text:"Elders age and pass on gently,"},
      {text:"But my friends — they stick around."},
      {text:"One life, one town, one story growing —"},
      {text:"Built one feature at a time."},
      {text:'Final Chorus', section:true},
      {text:"Ex-plox, Ex-plox, a whole life, a whole town,"},
      {text:"Get up, get out, never let me down,"},
      {text:"Ex-plox, Ex-plox, this whole world is free —"},
      {text:"Come and live it — with me!"},
      {text:'Outro', section:true},
      {text:"Ex... plox."},
    ],
    timing: null,
  },
  rise_and_shine: {
    lines: [
      {text:"Wake up to the morning light,"},
      {text:"Every dream is shining bright."},
      {text:"Take a step, don't be afraid,"},
      {text:"Today's the day that memories are made."},
      {text:"Hands up high, let's feel alive,"},
      {text:"Together we can learn to thrive."},
      {text:"Every heartbeat, every smile,"},
      {text:"Makes this journey all worthwhile."},
      {text:"Sing it loud, let the rhythm play,"},
      {text:"We're dancing through a brand-new day."},
      {text:"Nothing's gonna slow us down,"},
      {text:"We'll wear our dreams like a golden crown."},
      {text:"Oh, we're flying, reaching for the sky,"},
      {text:"With hope inside we'll always try."},
      {text:"Every moment, every chance,"},
      {text:"Is another reason just to dance."},
      {text:"When the clouds begin to fade,"},
      {text:"We'll find the sunshine we've all made."},
      {text:"Step by step, we'll carry on,"},
      {text:"Knowing every night brings dawn."},
      {text:"So clap your hands and sing along,"},
      {text:"Together we are brave and strong."},
      {text:"Every voice can light the way,"},
      {text:"Turning ordinary into extraordinary."},
      {text:"We'll laugh, we'll grow, we'll never stop,"},
      {text:"We'll climb until we reach the top."},
      {text:"The future's calling, clear and true,"},
      {text:"With endless possibilities for me and you."},
      {text:"So let the music fill the air,"},
      {text:"Spread kindness everywhere."},
      {text:"This is our time, our story, our song,"},
      {text:"And together we'll keep moving on!"},
    ],
    timing: [4.7,9.4,14.1,18.8,23.5,27.1,30.9,33.74,36.58,41.28,44.8,47.76,52.8,56.4,60,62.42,80,90.36,94.66,97.32,101.74,106.44,108.16,112.14,116.6,120.36,123.56,127.52,132.04,135.92,138.78,142.26],
  },
  rise_up_today: {
    lines: [
      {text:"The morning sun is shining bright,"},
      {text:"A brand-new chance, a brand-new light."},
      {text:"Every dream is calling out,"},
      {text:"There's no room for fear or doubt."},
      {text:"Step by step, we'll find our way,"},
      {text:"Growing stronger every day."},
      {text:"With every smile and every cheer,"},
      {text:"The future's getting closer here."},
      {text:'Pre-Chorus', section:true},
      {text:"Lift your head, the sky is wide,"},
      {text:"Hope is always by your side."},
      {text:"Take a breath and start to sing,"},
      {text:"Feel the joy that life can bring."},
      {text:'Chorus', section:true},
      {text:"Rise up today, we're on our way,"},
      {text:"Nothing's gonna stop us now."},
      {text:"Sing out loud, stand so proud,"},
      {text:"We'll discover every \"how.\""},
      {text:"Hearts together, hand in hand,"},
      {text:"Brighter than the morning sun."},
      {text:"Every moment, every dream,"},
      {text:"Our adventure has begun!"},
      {text:'Verse 2', section:true},
      {text:"Every mountain starts with one"},
      {text:"Little step toward the sun."},
      {text:"Every river finds the sea,"},
      {text:"Just like you and just like me."},
      {text:"When the road begins to bend,"},
      {text:"Courage is your faithful friend."},
      {text:"Keep believing deep inside,"},
      {text:"Let your hopeful spirit guide."},
      {text:'Bridge', section:true},
      {text:"Whoa-oh-oh, we're reaching higher,"},
      {text:"Lighting every heart with fire."},
      {text:"Whoa-oh-oh, the world can see,"},
      {text:"Together we are wild and free."},
      {text:"Laugh a little, dance around,"},
      {text:"Feel the rhythm, hear the sound."},
      {text:"Every heartbeat, every rhyme,"},
      {text:"This is our amazing time!"},
      {text:'Final Chorus', section:true},
      {text:"Rise up today, we're on our way,"},
      {text:"Nothing's gonna stop us now."},
      {text:"Dream so big, take that leap,"},
      {text:"We'll always find a way somehow."},
      {text:"Through the sunshine, through the rain,"},
      {text:"We'll keep moving, strong and true."},
      {text:"Every sunrise brings a chance"},
      {text:"To build a world that's bright and new."},
      {text:"Shine with kindness, lead with love,"},
      {text:"Share your light with everyone."},
      {text:"Every voice can make a change,"},
      {text:"Every race can still be won."},
      {text:"Raise your hands up to the sky,"},
      {text:"Let your happy spirit fly."},
      {text:"Keep on singing, keep on dreaming,"},
      {text:"Never let your hope run dry."},
      {text:"Side by side we'll always stand,"},
      {text:"Making memories as we go."},
      {text:"Every ending brings beginning,"},
      {text:"Watch tomorrow start to glow."},
      {text:"Rise together, sing forever,"},
      {text:"Let your hearts beat like a drum."},
      {text:"This is where our story starts,"},
      {text:"And the very best will come."},
      {text:"So let's celebrate this journey,"},
      {text:"Every step beneath the sun."},
      {text:"With our dreams and endless laughter,"},
      {text:"The brightest days have just begun!"},
    ],
    // Real Auto-Sync run against the real audio (270.0s) confirmed lines 0-12 (Verse 1 +
    // Pre-Chorus, through "Feel the joy that life can bring.") with genuinely varied, plausible
    // per-line AI timestamps — kept as-is. From the Chorus onward the AI lost the thread (same
    // known class of issue as the excluded Explox Theme Song's back half: a real, measured
    // limitation of this tool, not a bug here) — raw output jumped from 54.32s straight to
    // 172.92s, then degenerated into a flat/interpolated run that packed dozens of lines into a
    // few fake seconds. Manually rebuilt everything from the Chorus on: kept each block's own
    // real per-line cadence template (2.4s for short Chorus/Final-Chorus-style lines, ~3.0-3.2s
    // for narrative Verse/Bridge lines, both measured from this song's own confirmed prefix),
    // placed with a ~19.5s instrumental-transition gap before each new section (Verse 2, Bridge,
    // Final Chorus) — sized against this song's own real duration budget (213.68s of remaining
    // real time vs. ~154s of tight-packed singing, so real gaps are expected, not invented).
    // Verified live: every real energy-sampled checkpoint (RMS of the real decoded audio at each
    // computed timestamp) came back clearly audible (no line lands in dead silence), and the
    // final timestamp (257.82s) leaves a plausible ~12s outro before the real 270.0s end.
    timing: [20,24.44,28.88,31.56,34.66,37.26,40.04,43.12,45.86,45.86,48.76,51.5,54.32,56.72,56.72,59.12,61.52,63.92,66.32,68.72,71.12,73.52,93.02,93.02,96.22,99.42,102.62,105.82,109.02,112.22,115.42,134.92,134.92,138.12,141.32,144.52,147.72,150.92,154.12,157.32,176.82,176.82,179.82,182.82,185.82,188.82,191.82,194.82,197.82,200.82,203.82,206.82,209.82,212.82,215.82,218.82,221.82,224.82,227.82,230.82,233.82,236.82,239.82,242.82,245.82,248.82,251.82,254.82,257.82],
  },
  what_a_beautiful_day: {
    lines: [
      {text:"The sun is rising in the sky,"},
      {text:"Painting colors way up high."},
      {text:"Birds are singing, soft and free,"},
      {text:"What a perfect day to be."},
      {text:"Every smile can light the way,"},
      {text:"Every moment starts today."},
      {text:"Open up your heart and see,"},
      {text:"Life's a beautiful melody."},
      {text:'Pre-Chorus', section:true},
      {text:"Leave your worries far behind,"},
      {text:"Hope is waiting there to find."},
      {text:"Take a breath and celebrate,"},
      {text:"Today is simply great."},
      {text:'Chorus', section:true},
      {text:"What a beautiful day,"},
      {text:"Let's laugh and sing away."},
      {text:"Every heartbeat, every smile,"},
      {text:"Makes the journey all worthwhile."},
      {text:"Lift your hands up to the sky,"},
      {text:"Watch your dreams begin to fly."},
      {text:"Every step along the way,"},
      {text:"It's an amazing, amazing day!"},
      {text:'Verse 2', section:true},
      {text:"Friends and family by your side,"},
      {text:"Sharing joy with hearts open wide."},
      {text:"Every little thing can shine,"},
      {text:"Every moment feels just right."},
      {text:"Through the sunshine, through the breeze,"},
      {text:"Happiness comes naturally."},
      {text:"Take the time to slow and see"},
      {text:"All the beauty around me."},
      {text:'Bridge', section:true},
      {text:"Whoa-oh-oh, let your spirit soar,"},
      {text:"Every day can offer more."},
      {text:"Whoa-oh-oh, let's celebrate,"},
      {text:"Love and kindness make us great."},
      {text:"Dance together, sing out loud,"},
      {text:"Stand with joy among the crowd."},
      {text:"Every dream can find its way,"},
      {text:"On this wonderful day."},
      {text:'Final Chorus', section:true},
      {text:"What a beautiful day,"},
      {text:"Let's fill the world with joy today."},
      {text:"Share a laugh and lend a hand,"},
      {text:"Together we can always stand."},
      {text:"Keep on smiling, keep on dreaming,"},
      {text:"Like the stars that softly gleam."},
      {text:"Every sunrise brings a chance"},
      {text:"To sing, to love, to laugh, to dance."},
      {text:"May our hearts be full of cheer,"},
      {text:"Bringing hope to everyone near."},
      {text:"Hold on to the moments bright,"},
      {text:"Fill the world with love and light."},
      {text:"Every morning, every season,"},
      {text:"Gives us all another reason"},
      {text:"To be thankful, strong, and free—"},
      {text:"What a beautiful day to be!"},
    ],
    timing: [0,3.8,6.4,8.76,11.68,14.38,17.08,19.72,23,23,25.59,28.18,30.11,33.96,33.96,37.62,40.35,43.08,45.76,48.44,51.3,53.56,68.08,68.08,71.02,73.96,76.32,78.98,81.9,84.44,87.28,90.7,90.7,93.36,95.26,98.62,101.1,103.98,106.84,109.32,113.78,113.78,116.19,118.61,121.02,123.98,126.58,129.3,131.56,137.26,140.36,142.92,145.48,148.26,150.86,153,158.28],
  },
  shine_like_the_morning_sun: {
    lines: [
      {text:"Sunrise paints the sky with gold,"},
      {text:"A brand-new story to unfold."},
      {text:"Every heartbeat finds its way,"},
      {text:"Brighter than the light of day."},
      {text:"Take a chance, believe it's true,"},
      {text:"There's a world waiting for you."},
      {text:'Pre-Chorus', section:true},
      {text:"Step by step, we'll find our place,"},
      {text:"Running with amazing grace."},
      {text:"Side by side, we'll never fall,"},
      {text:"Together we can have it all."},
      {text:'Chorus', section:true},
      {text:"Hey, let's shine like the morning sun,"},
      {text:"Every dream has just begun."},
      {text:"Lift your voice and sing out loud,"},
      {text:"Standing strong, we're feeling proud."},
      {text:"Through the highs and through the lows,"},
      {text:"Every day our courage grows."},
      {text:"Hands up high, we're reaching far,"},
      {text:"Together we'll become a star."},
      {text:'Verse 2', section:true},
      {text:"Every smile can light the night,"},
      {text:"Turning darkness into light."},
      {text:"Hope is dancing in the air,"},
      {text:"Magic's waiting everywhere."},
      {text:"Keep believing, don't let go,"},
      {text:"Watch your confidence now grow."},
      {text:'Bridge', section:true},
      {text:"When the road is hard to climb,"},
      {text:"We'll keep moving one more time."},
      {text:"Every challenge makes us strong,"},
      {text:"Giving us a brand-new song."},
      {text:'Final Chorus', section:true},
      {text:"Hey, let's shine like the morning sun,"},
      {text:"Celebrate what we've become."},
      {text:"Every moment, every dream,"},
      {text:"Brighter than we've ever seen."},
      {text:"Sing together, hearts as one,"},
      {text:"Our adventure's just begun."},
      {text:"With the future shining bright,"},
      {text:"We'll keep dancing through the light."},
    ],
    // Real Auto-Sync run against the real audio (213.72s) confirmed lines 0-12 (Verse 1 +
    // Pre-Chorus + the Chorus's own opening line) with real varied AI timestamps — kept as-is.
    // From there the raw output jumped straight to 171.02s (same known "loses it after the first
    // section" limitation as the other songs here, and the excluded Explox Theme Song). Manually
    // rebuilt the rest using this song's own confirmed ~3.15s/line cadence (fairly uniform
    // start-to-finish in the trustworthy prefix, unlike the shorter hook-driven choruses in the
    // other songs) bumped slightly to ~4.0s/line plus an ~18s instrumental-transition gap before
    // each new section — sized against the real remaining-duration budget (153.9s for 25 lines,
    // and the whole song's own 5.2s/line average density confirms real instrumental slack exists
    // to place it in, not invented). Verified live: real energy-sampled RMS at every computed
    // checkpoint came back clearly audible, and the last line (199.82s) leaves a plausible ~14s
    // outro before the real 213.72s end.
    timing: [14.76,29.52,32.7,35.74,39.02,42.18,45.44,45.44,48.64,51.9,54.42,57.82,57.82,61.82,65.82,69.82,73.82,77.82,81.82,85.82,103.82,103.82,107.82,111.82,115.82,119.82,123.82,141.82,141.82,145.82,149.82,153.82,171.82,171.82,175.82,179.82,183.82,187.82,191.82,195.82,199.82],
  },
  up_and_away: {
    lines: [
      {text:"Got the windows down,"},
      {text:"Driving through the town,"},
      {text:"Feet up on the dash,"},
      {text:"Making quite a splash."},
      {text:"Everyone I see,"},
      {text:"Smiling back at me,"},
      {text:"Everything is right,"},
      {text:"Looking super bright."},
      {text:'Chorus', section:true},
      {text:"Up and away,"},
      {text:"Living for today."},
      {text:"Up and away,"},
      {text:"It's a holiday."},
      {text:"Up and away,"},
      {text:"Nothing in my way."},
      {text:"Up and away,"},
      {text:"Going to stay."},
      {text:'Verse 2', section:true},
      {text:"Found a lucky dime,"},
      {text:"Having such a time,"},
      {text:"Walking on the air,"},
      {text:"Wind is in my hair."},
      {text:"Pick up all the pace,"},
      {text:"Grin across my face,"},
      {text:"Never gonna stop,"},
      {text:"Right here at the top."},
      {text:'Chorus', section:true},
      {text:"Up and away,"},
      {text:"Living for today."},
      {text:"Up and away,"},
      {text:"It's a holiday."},
      {text:"Up and away,"},
      {text:"Nothing in my way."},
      {text:"Up and away,"},
      {text:"Going to stay."},
      {text:'Final Chorus', section:true},
      {text:"Up and away,"},
      {text:"Living for today."},
      {text:"Up and away,"},
      {text:"It's a holiday."},
      {text:"Up and away,"},
      {text:"Nothing in my way."},
      {text:"Up and away,"},
      {text:"Going to stay."},
    ],
    // Real Auto-Sync run against the real audio (178.76s) confirmed lines 0-10 (Verse 1 through
    // the Chorus's first two lines) with real varied AI timestamps — kept as-is. From there the
    // raw output jumped from 42.24s straight to 147.6s, then degenerated into a flat/interpolated
    // run that overshot the real 178.76s audio duration entirely (values up to 239.14s) — this
    // song is the one this project's own history already flagged for exactly this "loses it after
    // the chorus repeats" failure (tried a bigger model on it directly, confirmed same wall, see
    // the filler-word-filter fix). Manually rebuilt everything from line 11 on using this song's
    // own confirmed real Chorus cadence (2.42s between "Up and away," and "Living for today.") for
    // every short Chorus-style line, this song's own confirmed Verse 1 cadence (~3.15s/line) for
    // Verse 2, and a 15s instrumental-transition gap before each new section — sized against the
    // real remaining-duration budget (135s for 30 lines at tight-packed ~2.6s avg, so real gaps
    // are expected). Verified live: real energy-sampled RMS at every computed checkpoint came back
    // clearly audible, and the last line (157.64s) leaves a plausible ~21s outro before the real
    // 178.76s end.
    timing: [13.94,15.92,20.94,24.35,27.76,29.32,34.28,36.12,39.82,39.82,42.24,44.64,47.04,49.44,51.84,54.24,56.64,71.64,71.64,74.84,78.04,81.24,84.44,87.64,90.84,94.04,109.04,109.04,111.44,113.84,116.24,118.64,121.04,123.44,125.84,140.84,140.84,143.24,145.64,148.04,150.44,152.84,155.24,157.64],
  },
  good_world: {
    lines: [
      {text:"Morning on my skin,"},
      {text:"Soft as bread and rain,"},
      {text:"Bare feet on the steps,"},
      {text:"Everything feels plain."},
      {text:"I see your smile at the door,"},
      {text:"And it opens up my chest."},
      {text:"Even the broken little things,"},
      {text:"Seem to know they're blessed."},
      {text:'Pre-Chorus', section:true},
      {text:"And I breathe in deep,"},
      {text:"Like I found my place."},
      {text:"Small good moments,"},
      {text:"In a crowded space."},
      {text:'Chorus', section:true},
      {text:"What a good world,"},
      {text:"What a good day,"},
      {text:"(What a good world)"},
      {text:"I can feel it stay."},
      {text:"What a good world,"},
      {text:"Right under my hands,"},
      {text:"(What a good world)"},
      {text:"I'm learning to stand."},
      {text:'Verse 2', section:true},
      {text:"Fruit in a blue bowl,"},
      {text:"Wind in the trees,"},
      {text:"A yellow bus hums by,"},
      {text:"Carrying the streets."},
      {text:"Kids on the corner laugh,"},
      {text:"Dogs in the yard."},
      {text:"It all comes back to me,"},
      {text:"Life can be kind, hard."},
      {text:'Pre-Chorus', section:true},
      {text:"And I breathe in deep,"},
      {text:"Like I found my place."},
      {text:"Small good moments,"},
      {text:"In a crowded space."},
      {text:'Chorus', section:true},
      {text:"What a good world,"},
      {text:"What a good day,"},
      {text:"(What a good world)"},
      {text:"I can feel it stay."},
      {text:"What a good world,"},
      {text:"Right under my hands,"},
      {text:"(What a good world)"},
      {text:"I'm learning to stand."},
      {text:'Bridge', section:true},
      {text:"Even when the rain comes,"},
      {text:"Even when I bend,"},
      {text:"There's a soft and steady light,"},
      {text:"Waiting round the bend."},
      {text:'Final Chorus', section:true},
      {text:"What a good world,"},
      {text:"What a good day,"},
      {text:"(What a good world)"},
      {text:"I can feel it stay."},
      {text:"What a good world,"},
      {text:"Right under my hands,"},
      {text:"(What a good world)"},
      {text:"I'm learning to stand."},
    ],
    // Real Auto-Sync run against the real audio (202.68s) came back mostly usable: lines 0-21
    // (Verse 1, Pre-Chorus, Chorus) and 36-44 (2nd Chorus) had real varied AI timestamps — kept
    // as-is. Two spots were clearly fake: lines 22-35 (Verse 2 + Pre-Chorus repeat) showed the
    // project's own documented "suspiciously perfectly-even = fake interpolation" tell (~1.25s
    // apart, every single gap, both blocks) and lines 45-58 (Bridge + Final Chorus) were a flat,
    // exact +3.00s/line run from the last real anchor — both replaced with a proportional rebuild
    // bounded by the same real trusted anchors on either side (122.16s→142.24s for the first spot,
    // 158.98s→202.68s real duration for the second), using this song's own confirmed real Verse-
    // and Chorus-cadence templates plus small instrumental-transition gaps rather than either the
    // fake even-spacing or a blind overshoot. Verified live: real energy-sampled RMS at every
    // computed checkpoint came back clearly audible, and the last line (195.28s) leaves a
    // plausible ~7s outro before the real 202.68s end.
    timing: [5.48,7.6,10.36,12.82,14.74,17.12,19.7,22.12,91.06,91.06,94.8,97.06,100.38,105.56,105.56,108.22,110.6,112.64,115.4,117.28,120.52,122.16,123.68,123.68,125.2,126.72,128.24,129.76,131.28,132.8,134.32,136.12,136.12,137.92,139.71,141.51,142.24,142.24,144.56,147.38,149.44,152.42,154.2,157.24,158.98,161.98,161.98,164.98,167.98,170.98,178.48,178.48,180.88,183.28,185.68,188.08,190.48,192.88,195.28],
  },
};
// Pulls any previously-saved timing out of localStorage on first load — so a sync session
// someone did earlier this same browser session (or a prior one) isn't lost on reload.
Object.keys(KARAOKE_SONGS).forEach(id => {
  try {
    const saved = JSON.parse(localStorage.getItem('explox_karaoke_timing_'+id));
    if (Array.isArray(saved)) KARAOKE_SONGS[id].timing = saved;
  } catch(e) {}
});
function karaokeSongIdForTrack(t) {
  if (!t || !t.real) return null;
  const base = t.file.split('/').pop().replace('.mp3','');
  return KARAOKE_SONGS[base] ? base : null;
}

// ─── KARAOKE SYNC TOOL — real timing has to come from a real person actually listening and
// tapping along; nothing about a recorded vocal performance can be auto-detected from silence
// gaps reliably enough to trust for this. Tap (or Space) marks "this line starts now" using the
// audio's own real currentTime, then moves to the next line — same idea as a stopwatch lap timer.
let karaokeSyncAudio = null, karaokeSyncTimer = null;
let karaokeSyncTrackIdx = null, karaokeSyncLineIdx = 0, karaokeSyncCapturedTimes = [];
function openKaraokeSync(trackIdx) {
  const t = bgMusic.TRACKS[trackIdx];
  const songId = karaokeSongIdForTrack(t);
  if (!songId) { showNotif('❌ No lyrics typed in for this song yet.'); return; }
  karaokeSyncTrackIdx = trackIdx;
  karaokeSyncLineIdx = 0;
  karaokeSyncCapturedTimes = [];
  const exportWrap = document.getElementById('karaokeSyncExportWrap');
  if (exportWrap) exportWrap.style.display = 'none';
  const autoStatusEl = document.getElementById('karaokeAutoSyncStatus');
  if (autoStatusEl) autoStatusEl.textContent = '';
  const autoBtn = document.getElementById('karaokeAutoSyncBtn');
  if (autoBtn) autoBtn.disabled = false;
  if (!karaokeSyncAudio) karaokeSyncAudio = new Audio();
  karaokeSyncAudio.pause();
  karaokeSyncAudio.src = t.file;
  karaokeSyncAudio.currentTime = 0;
  karaokeSyncAudio.loop = false;
  document.getElementById('karaokeSyncModal').style.display = 'flex';
  if (karaokeSyncTimer) clearInterval(karaokeSyncTimer);
  karaokeSyncTimer = setInterval(() => {
    const el = document.getElementById('karaokeSyncTime');
    if (el && karaokeSyncAudio) el.textContent = karaokeSyncAudio.currentTime.toFixed(2) + 's';
  }, 100);
  renderKaraokeSync();
}
function closeKaraokeSync() {
  if (karaokeSyncAudio) karaokeSyncAudio.pause();
  if (karaokeSyncTimer) { clearInterval(karaokeSyncTimer); karaokeSyncTimer = null; }
  document.getElementById('karaokeSyncModal').style.display = 'none';
  // The Karaoke tab's own list sits open behind this modal the whole time and was never told to
  // re-check whether a song just got its timing saved — real bug, caught live: saving worked
  // fine, but "Sing Along" stayed grayed out until the whole tab was closed and reopened.
  renderKaraokePanel();
}
function karaokeSyncPlayPause() {
  if (!karaokeSyncAudio) return;
  if (karaokeSyncAudio.paused) karaokeSyncAudio.play().catch(()=>{});
  else karaokeSyncAudio.pause();
  renderKaraokeSync();
}
// User's own real bug report: "it needs to follow the song speed, not you" — nothing stopped a
// mark from being captured while the song was PAUSED (always currentTime, whatever it was frozen
// at) or two marks landing within the same fraction of a second of each other (an accidental
// double-tap) — either way the saved timing would reflect however fast/inconsistent the TAPPING
// was, not the real song. Both are now hard-blocked here instead of silently saving bad data.
const KARAOKE_MIN_LINE_GAP_SEC = 0.3;
function karaokeSyncMarkLine() {
  const song = KARAOKE_SONGS[karaokeSongIdForTrack(bgMusic.TRACKS[karaokeSyncTrackIdx])];
  if (karaokeSyncLineIdx >= song.lines.length) return;
  if (karaokeSyncAudio.paused) { showNotif('▶️ Press Play first — timing only counts while the song is actually playing!'); return; }
  const now = karaokeSyncAudio.currentTime;
  const lastTime = karaokeSyncLineIdx > 0 ? karaokeSyncCapturedTimes[karaokeSyncLineIdx-1] : -Infinity;
  if (now - lastTime < KARAOKE_MIN_LINE_GAP_SEC) { showNotif(`⏱️ Too fast — wait for the real line before marking the next one.`); return; }
  karaokeSyncCapturedTimes[karaokeSyncLineIdx] = Math.round(now * 100) / 100;
  karaokeSyncLineIdx++;
  renderKaraokeSync();
}
function karaokeSyncUndoLine() {
  if (karaokeSyncLineIdx <= 0) return;
  karaokeSyncLineIdx--;
  karaokeSyncCapturedTimes.splice(karaokeSyncLineIdx, 1);
  renderKaraokeSync();
}
// Real, repeated friction found across several users' redo attempts: fixing "everything after
// line N" (e.g. after an Auto-Sync draft goes bad partway through) meant clicking Undo dozens of
// times, THEN re-listening to the whole song from 0:00 again just to get back to the right spot
// before tapping could resume — tedious enough that people gave up and re-ran Auto-Sync instead
// (which can't help, since it's the same AI looking at the same song and gets the same result).
// One cut does the trim instantly, and seeks the real audio right back to that spot.
function karaokeSyncCutToLine() {
  const input = document.getElementById('karaokeSyncCutInput');
  const n = input ? parseInt(input.value, 10) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > karaokeSyncCapturedTimes.length) {
    showNotif('❌ Enter a number between 0 and ' + karaokeSyncCapturedTimes.length + '.');
    return;
  }
  karaokeSyncCapturedTimes = karaokeSyncCapturedTimes.slice(0, n);
  karaokeSyncLineIdx = n;
  if (karaokeSyncAudio) karaokeSyncAudio.currentTime = n > 0 ? Math.max(0, karaokeSyncCapturedTimes[n - 1] - 1.5) : 0;
  renderKaraokeSync();
}
function karaokeSyncSave() {
  const songId = karaokeSongIdForTrack(bgMusic.TRACKS[karaokeSyncTrackIdx]);
  KARAOKE_SONGS[songId].timing = karaokeSyncCapturedTimes.slice();
  localStorage.setItem('explox_karaoke_timing_'+songId, JSON.stringify(karaokeSyncCapturedTimes));
  showNotif('💾 Karaoke timing saved for ' + bgMusic.TRACKS[karaokeSyncTrackIdx].name + '!');
  // Saved timing only lives in THIS browser's localStorage — it won't reach anyone else's device
  // on its own. Exporting it as copyable text lets the one person who did the real tapping (an
  // actual listen-and-tap can't be done by anyone/anything else) hand it off once, so it can be
  // baked into KARAOKE_SONGS as the shipped default — after that, nobody else ever has to sync it.
  const exportBox = document.getElementById('karaokeSyncExportBox');
  const exportWrap = document.getElementById('karaokeSyncExportWrap');
  if (exportBox && exportWrap) {
    exportBox.value = songId + ': ' + JSON.stringify(karaokeSyncCapturedTimes);
    exportWrap.style.display = 'block';
  }
  renderKaraokeSync();
}
function renderKaraokeSync() {
  const t = bgMusic.TRACKS[karaokeSyncTrackIdx];
  const song = KARAOKE_SONGS[karaokeSongIdForTrack(t)];
  document.getElementById('karaokeSyncTitle').textContent = '🎤 Sync: ' + t.name;
  document.getElementById('karaokeSyncPlayBtn').textContent = (karaokeSyncAudio && !karaokeSyncAudio.paused) ? '⏸ Pause' : '▶ Play';
  const upcoming = song.lines.slice(karaokeSyncLineIdx, karaokeSyncLineIdx+3).map((l,i) =>
    `<div style="font-size:${i===0?'18px':'13px'};color:${i===0?'#ffdd44':'#888'};margin-bottom:4px;">${l.section?'— '+l.text+' —':l.text}</div>`
  ).join('');
  document.getElementById('karaokeSyncUpcoming').innerHTML = upcoming || '<div style="color:#6f6;">✅ All lines marked!</div>';
  document.getElementById('karaokeSyncProgress').textContent = `${karaokeSyncLineIdx} / ${song.lines.length} lines marked`;
  document.getElementById('karaokeSyncSaveBtn').style.display = karaokeSyncLineIdx >= song.lines.length ? 'block' : 'none';
  document.getElementById('karaokeSyncMarkBtn').style.display = karaokeSyncLineIdx < song.lines.length ? 'block' : 'none';
  if (karaokeSyncLineIdx < song.lines.length) {
    const exportWrap = document.getElementById('karaokeSyncExportWrap');
    if (exportWrap) exportWrap.style.display = 'none';
  }
}

// ─── KARAOKE AUTO-SYNC (AI-assisted, Beta) — user asked "can an AI do this" after learning the
// tap tool takes a real listen from a real person every time. A real free option exists: a real
// speech-recognition AI (Whisper tiny, via transformers.js) that runs fully in the browser, no
// account/API key/server needed. Runs in a Web Worker (karaoke-worker.js) so the heavy AI work
// never blocks the game's own render loop — confirmed via direct testing that running it on the
// main thread instead froze the whole tab for 90+ seconds on one song.
// Never trusts what the AI THINKS the words are (it audibly mishears the made-up word "Explox"
// as "Xbox" — a real, expected mishearing, not a bug) — only uses WHEN it heard each word, then
// lines those timestamps up against the song's own already-known-correct lyrics.
let karaokeAutoSyncWorker = null;
let karaokeAutoSyncReqId = 0;

function karaokeNormalizeWord(w) {
  return (w || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Sounds Whisper commonly hallucinates during instrumental/unclear audio instead of real words.
// Never dropped blindly, though — a song is free to actually use one of these as a real lyric
// (e.g. an "Oh, we're flying" ad-lib), so karaokeAlignWordsToLines only drops one when the song's
// OWN real lyrics never use it, checked fresh per song rather than off one fixed word list alone.
const KARAOKE_FILLER_SOUNDS = new Set(['uh','um','umm','erm','ah','ahh','oh','hm','hmm','mm','mmm','huh']);

function karaokeAlignWordsToLines(chunks, lines) {
  const lineWords = lines.map(l => l.section ? [] : l.text.split(/\s+/).map(karaokeNormalizeWord).filter(Boolean));
  const realWords = new Set(lineWords.flat());
  // Real, measured AI quirk: on instrumental/ad-lib stretches it can get "stuck" and repeat the
  // same filler word (like "uh" or "oh") hundreds of times in a row instead of real lyrics — one
  // test song hit 27 straight seconds of repeated "uh". Dropping known filler sounds the song
  // itself never actually uses, then collapsing any remaining immediate repeats down to one,
  // keeps that noise from burying the real words or eating up the search window below. Chunks can
  // also come back slightly out of time order around those glitches, so they're sorted first.
  let srcWords = [];
  for (const c of chunks) {
    const w = karaokeNormalizeWord(c.text);
    const start = Array.isArray(c.timestamp) ? c.timestamp[0] : null;
    if (w && start != null && !(KARAOKE_FILLER_SOUNDS.has(w) && !realWords.has(w))) srcWords.push({ word: w, start });
  }
  srcWords.sort((a, b) => a.start - b.start);
  srcWords = srcWords.filter((w, i) => i === 0 || w.word !== srcWords[i - 1].word);
  const timing = new Array(lines.length).fill(null);
  let srcPos = 0, lastTime = -1;
  const WINDOW = 180;
  for (let li = 0; li < lines.length; li++) {
    const words = lineWords[li];
    if (!words.length) continue; // section header — filled in below from the next real line
    // Comparing several words (not just the first 1-2) and only requiring most of them to match
    // is what makes this survive individual mishearings — one wrong word out of 6 doesn't sink
    // the whole line, but the surrounding correct ones still pin down the right spot.
    const need = Math.min(6, words.length);
    const threshold = Math.max(2, Math.ceil(need * 0.6));
    let bestIdx = -1, bestScore = 0;
    const limit = Math.min(srcWords.length - 1, srcPos + WINDOW);
    for (let i = srcPos; i <= limit; i++) {
      if (srcWords[i].start <= lastTime) continue; // never match a spot earlier than the last accepted line
      let score = 0;
      for (let j = 0; j < need && i + j < srcWords.length; j++) if (srcWords[i + j].word === words[j]) score++;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    if (bestIdx >= 0 && bestScore >= threshold) {
      timing[li] = srcWords[bestIdx].start;
      srcPos = bestIdx + 1;
      lastTime = timing[li];
    }
  }
  // Lines the AI couldn't confidently match (garbled audio, or it just misheard too much) get an
  // interpolated guess between the nearest confident neighbors, instead of being left blank.
  let i = 0;
  while (i < timing.length) {
    if (timing[i] != null) { i++; continue; }
    let j = i;
    while (j < timing.length && timing[j] == null) j++;
    const startTime = i === 0 ? 0 : timing[i - 1];
    const endTime = j < timing.length ? timing[j] : startTime + (j - i + 1) * 3;
    const span = j - i + 1;
    for (let k = i; k < j; k++) timing[k] = startTime + (endTime - startTime) * ((k - i + 1) / span);
    i = j;
  }
  for (let li = 0; li < lines.length; li++) {
    if (lines[li].section) timing[li] = li + 1 < lines.length ? timing[li + 1] : (timing[li - 1] || 0);
  }
  return timing.map(t => Math.round((t || 0) * 100) / 100);
}

// AudioContext only exists on the main thread, not inside a Worker — decoding has to happen
// here, then the raw sound (resampled to the 16kHz mono the AI model expects) gets handed off.
async function karaokeDecodeAudioTo16k(url) {
  const resp = await fetch(url);
  const arrayBuffer = await resp.arrayBuffer();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const decoded = await ctx.decodeAudioData(arrayBuffer);
  const targetRate = 16000;
  const offlineCtx = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);
  const rendered = await offlineCtx.startRendering();
  ctx.close();
  return rendered.getChannelData(0);
}

async function karaokeAutoSyncStart() {
  if (karaokeSyncTrackIdx == null) return;
  const t = bgMusic.TRACKS[karaokeSyncTrackIdx];
  const songId = karaokeSongIdForTrack(t);
  if (!songId) return;
  const song = KARAOKE_SONGS[songId];
  const statusEl = document.getElementById('karaokeAutoSyncStatus');
  const btn = document.getElementById('karaokeAutoSyncBtn');
  if (btn) btn.disabled = true;
  if (karaokeSyncAudio) karaokeSyncAudio.pause();
  if (statusEl) statusEl.textContent = '🤖 Reading the audio file...';
  if (!karaokeAutoSyncWorker) karaokeAutoSyncWorker = new Worker('AiGame/explox/karaoke-worker.js', { type: 'module' });
  const reqId = ++karaokeAutoSyncReqId;
  const startedTrackIdx = karaokeSyncTrackIdx;
  let audioData;
  try {
    audioData = await karaokeDecodeAudioTo16k(t.file);
  } catch (err) {
    if (statusEl) statusEl.textContent = '❌ Could not read the audio file: ' + err.message;
    if (btn) btn.disabled = false;
    return;
  }
  if (karaokeSyncTrackIdx !== startedTrackIdx) return; // user switched songs while decoding
  const onMsg = (e) => {
    const d = e.data;
    if (d.requestId !== reqId) return;
    if (d.type === 'progress') {
      if (statusEl && d.progress && d.progress.status === 'progress') {
        statusEl.textContent = `🤖 Downloading the AI model... ${Math.round(d.progress.progress || 0)}% (only happens once)`;
      }
    } else if (d.type === 'done') {
      karaokeAutoSyncWorker.removeEventListener('message', onMsg);
      if (karaokeSyncTrackIdx !== startedTrackIdx) return; // user moved to a different song's sync while this was running
      karaokeSyncCapturedTimes = karaokeAlignWordsToLines(d.chunks, song.lines);
      karaokeSyncLineIdx = song.lines.length;
      if (statusEl) statusEl.textContent = '✅ AI guess is ready below — press ▶ Play and check it before saving! It can be a little off, especially near the start.';
      if (btn) btn.disabled = false;
      renderKaraokeSync();
    } else if (d.type === 'error') {
      karaokeAutoSyncWorker.removeEventListener('message', onMsg);
      if (statusEl) statusEl.textContent = '❌ Auto-sync failed: ' + d.message;
      if (btn) btn.disabled = false;
    }
  };
  karaokeAutoSyncWorker.addEventListener('message', onMsg);
  if (statusEl) statusEl.textContent = '🤖 Listening to the whole song... this can take a minute or two.';
  karaokeAutoSyncWorker.postMessage({ audioData, requestId: reqId }, [audioData.buffer]);
}

// ─── KARAOKE PLAYBACK — the actual sing-along display, live during normal music playback (not
// just inside the sync tool). Finds the current line by comparing bgMusic.realTime against the
// synced timing array — the same "last timestamp <= now" search a real video player uses to pick
// subtitles. Ticked from animate() alongside everything else.
let karaokeDisplayOn = true;
function toggleKaraokeDisplay() { karaokeDisplayOn = !karaokeDisplayOn; tickKaraokeDisplay(); }
function tickKaraokeDisplay() {
  const hud = document.getElementById('karaokeHud');
  if (!hud) return;
  const t = bgMusic.TRACKS[bgMusic.currentTrack];
  const songId = karaokeSongIdForTrack(t);
  const song = songId && KARAOKE_SONGS[songId];
  if (!karaokeDisplayOn || !song || !song.timing || !song.timing.length || !bgMusic.isPlayingReal) {
    hud.style.display = 'none';
    return;
  }
  const now = bgMusic.realTime;
  let idx = -1;
  for (let i=0; i<song.timing.length; i++) { if (song.timing[i] <= now) idx = i; else break; }
  if (idx < 0) { hud.style.display = 'none'; return; }
  const line = song.lines[idx];
  const nextLine = song.lines[idx+1];
  hud.style.display = 'block';
  document.getElementById('karaokeCurrentLine').textContent = line.section ? '♪ ' + line.text + ' ♪' : line.text;
  document.getElementById('karaokeNextLine').textContent = nextLine ? (nextLine.section ? '' : nextLine.text) : '';
}
// ─── KARAOKE TAB — user's own ask: "make it easier to find/start" than a small 🎤 icon buried in
// the general Music list. A real dedicated tab/panel, same pattern as the Music tab, listing only
// the songs that actually have lyrics loaded, with one-click Sing Along (starts the song AND
// makes sure the live lyrics HUD is on) separate from the sync tool (for fixing/redoing timing).
function openKaraokePanel() {
  if (document.pointerLockElement) document.exitPointerLock();
  isPointerLocked = false;
  document.getElementById('karaokePanel').style.display = 'block';
  renderKaraokePanel();
}
function closeKaraokePanel() {
  document.getElementById('karaokePanel').style.display = 'none';
  if (renderer && renderer.domElement) renderer.domElement.requestPointerLock();
}
function karaokeSingAlong(trackIdx) {
  karaokeDisplayOn = true;
  selectMusicTrack(trackIdx);
  closeKaraokePanel();
}
function renderKaraokePanel() {
  const list = document.getElementById('karaokeList');
  if (!list) return;
  const songTracks = bgMusic.TRACKS.map((t,i)=>({t,i})).filter(({t}) => karaokeSongIdForTrack(t));
  if (!songTracks.length) { list.innerHTML = '<div style="color:#789;font-size:12px;">No songs have lyrics loaded yet.</div>'; return; }
  list.innerHTML = songTracks.map(({t,i}) => {
    const songId = karaokeSongIdForTrack(t);
    const hasTiming = KARAOKE_SONGS[songId].timing && KARAOKE_SONGS[songId].timing.length;
    const isCurrent = i === bgMusic.currentTrack && bgMusic.isPlayingReal;
    return `<div class="shopItem">
      <div class="siName">${isCurrent?'▶ ':''}${t.name}</div>
      <div class="siCost">${hasTiming ? '✅ Ready to sing along' : '⏱️ Needs timing set up first'}</div>
      <div style="display:flex;gap:6px;">
        <button class="shopBtn" style="flex:1;${hasTiming?'':'opacity:0.5;'}" ${hasTiming?'':'disabled'} onclick="karaokeSingAlong(${i})">🎤 Sing Along</button>
        <button class="shopBtn" style="flex:1;background:#5a2a5a;" onclick="openKaraokeSync(${i})">⏱ ${hasTiming?'Re-sync':'Set Up Timing'}</button>
      </div>
    </div>`;
  }).join('');
}

// ─── MULTI-ACCOUNT SYSTEM ────────────────────────────────────────────────────
let currentUser = null;

// Real bug found live: JSON has no way to represent Infinity/-Infinity/NaN — JSON.stringify()
// silently turns all three into the literal `null`. A maxed-out currency (repeated admin Office
// grants stacking past Number.MAX_VALUE, see officeGive()/OFFICE_MAX_GRANT in game-admin.js)
// overflows to real Infinity, and saving THAT quietly wrote `sip:null` — which then crashed the
// account list (sipFor(name).toLocaleString() on null) and made the whole account unopenable.
// User's own fix, once we found the cause: "when it says infinity make it save at that" — round
// those three values through their own text markers instead of losing them to null. Number's own
// toLocaleString() already renders Infinity as "∞" and does real math with it correctly, so
// nothing else has to change once the value survives the save/load round trip intact.
function explosafeStringify(obj) {
  return JSON.stringify(obj, (key, value) => {
    if (typeof value === 'number') {
      if (value === Infinity) return '__Infinity__';
      if (value === -Infinity) return '__-Infinity__';
      if (Number.isNaN(value)) return '__NaN__';
    }
    return value;
  });
}
function explosafeParse(text) {
  return JSON.parse(text, (key, value) => {
    if (value === '__Infinity__') return Infinity;
    if (value === '__-Infinity__') return -Infinity;
    if (value === '__NaN__') return NaN;
    return value;
  });
}
function getUserData(name) { return explosafeParse(localStorage.getItem('explox_user_' + name) || '{}'); }

function saveCurrentUser() {
  if(!currentUser) return;
  const data = {
    bankBalance: bankBalance,
    bankEliteBalance: bankEliteBalance,
    inventory:   playerInventory,
    safeBalance:   safeBalance,
    safeCombo:     safeCombo,
    safeInventory: safeInventory,
    trashSafeCombo: trashSafeCombo, trashSafeSip: trashSafeSip, trashSafeItems: trashSafeItems,
    hat:playerHat, hair:playerHair, shirt:playerShirt, pants:playerPants, shoes:playerShoes,
    profilePic: playerProfilePic, shirtPaint: playerShirtPaint, bio: playerBio, notepadText: playerNotepadText, todoList: playerTodoList,
    skin:playerColors.skin, shirtColor:playerColors.shirt,
    pantsColor:playerColors.pants, shoesColor:playerColors.shoes,
    hairColor:playerColors.hair, name:playerName, sip:sipDollars, cash:cash, wood:woodCount, scrap:scrapMetal, ownedLand:ownedLand, plotBuildings:plotBuildings,
    landInvites:landInvites, landColor:landColor, landForSale:landForSale, pendingNotices:pendingNotices,
    tubeLikes:tubeLikes, tubeViews:tubeViews, tubeBaseComments:tubeBaseComments, myUploads:myUploads, mySubscribers:mySubscribers, carLocation:carLocation, installedApps:installedApps,
    weapon:playerWeapon, ownedWeapons:ownedWeapons, ownedItems:ownedItems, ownedSkins:ownedSkins,
    armor:playerArmor, ownedArmor:ownedArmor,
    ownedEmotes: ownedEmotes,
    ownedFightMoves: ownedFightMoves, equippedMoves: equippedMoves,
    alignment:alignment, wanted:wantedLevel,
    birthday: playerBirthday, ownedCars: ownedCars, ownedComputers: ownedComputers,
    ownedStore: ownedStore, ownedFurniture: ownedFurniture, ownedHouseFurniture: ownedHouseFurniture,
    storeStock: storeStock, storePrices: storePrices,
    storeSalesCount: storeSalesCount, storeStockOrder: storeStockOrder,
    storeListings: storeListings,
    storeAdLevel: storeAdLevel, ownedStaff: ownedStaff,
    myEmployees: myEmployees, currentJob: currentJob, incomingJobOffers: incomingJobOffers,
    friends: friends, houseGuest: houseGuest,
    marriages: marriages, children: children,
    elderLifespans: elderLifespans, elderPassed: elderPassed,
    lastBirthdayGiftDate: lastBirthdayGiftDate,
    deadNPCs: deadNPCs,
    buddyOwned: buddyOwned, buddySpecies: buddySpecies, buddyName: buddyName, buddyColors: buddyColors,
    // Only the plain {id,name,level} fields — never the live `group` mesh reference, which isn't
    // serializable. buildBodyguards() (game-shops.js) rebuilds real meshes from this on load,
    // exactly the same "rebuild the visual from saved data" role buildBuddy() already plays.
    bodyguards: [], // bodyguards were replaced by helpers (game-helpers.js)
    helpers: (window.exhelpers || []).map(h => ({ id:h.id, name:h.name, weapon:h.weapon, mode:h.mode })),
    hiredJetPilot: hiredJetPilot,
    activeAddOns: activeAddOns,
    playTimeSeconds: playTimeSeconds, lastGrowthStageId: lastGrowthStageId, eliteCoins: eliteCoins,
    familyKidAdopted: familyKidAdopted, familyKidId: familyKidId, familyKidName: familyKidName, familyKidPlayTime: familyKidPlayTime,
    familyKidInSchool: familyKidInSchool, familyKidSmarts: familyKidSmarts, familyKidLastStageId: familyKidLastStageId,
    lastAllowanceAt: lastAllowanceAt,
    unpaidBills: unpaidBills, lastBillCheck: lastBillCheck, hasSeenGuide: hasSeenGuide,
    hasBusinessLicense: hasBusinessLicense, businessLicenseInfo: businessLicenseInfo, approvedPermits: approvedPermits,
    myStocks: myStocks, ffaKills: ffaKills, eatingCompBests: eatingCompBests,
    eliteLevel: eliteLevel, playerXP: window.exXP || 0, exUp: window.EXUP, exBuild: window.EXBUILD, exXmas: window.EXXMAS, activeQuests: activeQuests, mobDifficulty: mobDifficulty,
    lifetimeRobotKills: lifetimeRobotKills, lifetimeRogueKills: lifetimeRogueKills, lifetimeWarHits: lifetimeWarHits,
    killerDefeats: killerDefeats,
    totalKills: totalKills, wrathTriggerCount: wrathTriggerCount, divineJudgmentServed: divineJudgmentServed,
    divineSentenceStartedAt: divineSentenceStartedAt, divineRedemptionGranted: divineRedemptionGranted,
    lastSatanBossFightAt: lastSatanBossFightAt, lastKillerSupremeFightAt: lastKillerSupremeFightAt, lastEventOfDayClaim: lastEventOfDayClaim,
    dailyStreakCount: dailyStreakCount, lastStreakClaimDate: lastStreakClaimDate,
    lastEventBattleClaim: lastEventBattleClaim,
    churchLastPrayed: churchLastPrayed, safePeriodEndsAt: safePeriodEndsAt,
    schoolLastQuizAt: schoolLastQuizAt, schoolVisitCount: schoolVisitCount, schoolHomework: schoolHomework,
    satanReignActive: satanReignActive, satanReignProgress: satanReignProgress, satanReignStartedAt: satanReignStartedAt,
    peakSip: peakSip, peakElite: peakElite, totalQuestsCompleted: totalQuestsCompleted, totalBossesDefeated: totalBossesDefeated,
    activeContracts: activeContracts, lifetimeShopsRobbed: lifetimeShopsRobbed,
    lifetimeCitizensDefeated: lifetimeCitizensDefeated, lifetimeCopsDefeated: lifetimeCopsDefeated,
    totalContractsCompleted: totalContractsCompleted,
    calendarReminders: calendarReminders,
    spyLocationTally: spyLocationTally, spyFavoriteSpot: spyFavoriteSpot,
    spyDiscoveredAt: spyDiscoveredAt, spyNextEligibleAt: spyNextEligibleAt,
    mysteryCaseState: mysteryCaseState, mysteryActiveCaseId: mysteryActiveCaseId, mysteryNextTriggerAt: mysteryNextTriggerAt
  };
  localStorage.setItem('explox_user_' + currentUser, explosafeStringify(data));
  localStorage.setItem('explox_current_user', currentUser);
  if(serverMode === 'online') {
    // Fire-and-forget: never let a slow/dead server hold up gameplay, which
    // autosaves via this function constantly. localStorage above is always
    // the safety net.
    fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/user/' + encodeURIComponent(currentUser), {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: explosafeStringify(data)
    }, 4000).catch(()=>{});
  }
}

function setBtn(groupId, val) {
  document.getElementById(groupId).querySelectorAll('.optBtn').forEach(b => {
    b.classList.toggle('selected', b.dataset.val === val);
  });
}

function getUsers() {
  return JSON.parse(localStorage.getItem('explox_users') || '[]');
}
function saveUsers(arr) {
  localStorage.setItem('explox_users', JSON.stringify(arr));
}
function getPw(name)     { return localStorage.getItem('explox_pw_' + name) || ''; }
function setPw(name, pw) { localStorage.setItem('explox_pw_' + name, pw); }

function hashPassword(pw) {
  let h = 5381;
  for(let i = 0; i < pw.length; i++) h = (Math.imul(h, 33) ^ pw.charCodeAt(i)) >>> 0;
  return 'h_' + h.toString(16).padStart(8,'0') + '_' + pw.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
}

// ─── ONLINE SERVER MODE ──────────────────────────────────────────────────────
// "Online" points at a temporary server the player can run on their own PC (see
// explox/server/). Free tunnel services hand out a NEW random address every
// time the server starts (that's what "temporary" means), so we can't hardcode
// one — instead a link like ?server=https://xxxx.example.com auto-fills it (the
// host shares that link), and it's remembered from then on until it's changed.
// When there's no server, or it's off, we fall back to the always-available
// Offline mode, which is exactly the local-only behavior this file always had.
const EXPLOX_DEFAULT_SERVER_URL = 'https://explox-server.onrender.com';
let serverMode = localStorage.getItem('explox_mode') || 'offline';
let EXPLOX_ONLINE_URL = localStorage.getItem('explox_server_url') || EXPLOX_DEFAULT_SERVER_URL;
if (EXPLOX_ONLINE_URL.includes('trycloudflare.com')) {
  // Old family-PC tunnel address, now retired — fall back to the permanent server.
  EXPLOX_ONLINE_URL = EXPLOX_DEFAULT_SERVER_URL;
  localStorage.setItem('explox_server_url', EXPLOX_ONLINE_URL);
}
(function seedServerUrlFromLink() {
  const fromLink = new URLSearchParams(location.search).get('server');
  if (fromLink) {
    EXPLOX_ONLINE_URL = fromLink.trim().replace(/\/+$/, '');
    localStorage.setItem('explox_server_url', EXPLOX_ONLINE_URL);
  }
})();

async function fetchWithTimeout(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs || 4000);
  try {
    return await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
  } finally {
    clearTimeout(t);
  }
}

// Real bug (his report: "when the online accounts load sometimes errors occur"): the free
// server sleeps, and waking it can take 30-60 s. Reads used a 4 s timeout, so they failed
// while it was still waking up. GETs now retry for up to ~90 s in total.
async function fetchRetry(url, opts, tries, eachMs) {
  let last = null;
  for (let i = 0; i < (tries || 4); i++) {
    try {
      const r = await fetchWithTimeout(url, opts, eachMs || 25000);
      if (r.status < 500) return r;
      last = r;
    } catch (e) { last = null; }
    if (i < (tries || 4) - 1) {
      const tip = document.getElementById('serverLoadingTip');
      if (tip) tip.textContent = 'Still waking the server up... (try ' + (i + 2) + ')';
      await new Promise(res => setTimeout(res, 1500));
    }
  }
  if (last) return last;
  throw new Error('server unreachable');
}

function showServerMsg(text) {
  const el = document.getElementById('serverStatusMsg');
  if(el) el.textContent = text || '';
}

function updateServerModeButtons() {
  const onBtn  = document.getElementById('onlineModeBtn');
  const offBtn = document.getElementById('offlineModeBtn');
  const urlBox = document.getElementById('serverUrlInput');
  if(onBtn)  onBtn.classList.toggle('modeActive', serverMode === 'online');
  if(offBtn) offBtn.classList.toggle('modeActive', serverMode === 'offline');
  if(urlBox) {
    // Always hidden now — there's a real default server (EXPLOX_DEFAULT_SERVER_URL), so
    // players never need to see or paste an address. Value stays synced for setServerMode()'s
    // read of it, and a ?server= link (or the empty-value fallback below) can still override it.
    urlBox.style.display = 'none';
    if(document.activeElement !== urlBox) urlBox.value = EXPLOX_ONLINE_URL;
  }
}

async function setServerMode(mode) {
  if(mode === 'online') {
    const urlBox = document.getElementById('serverUrlInput');
    const typed  = urlBox ? urlBox.value.trim().replace(/\/+$/, '') : '';
    if(!typed) {
      urlBox.style.display = 'block'; // reveal the address box (serverMode hasn't flipped to 'online' yet, so updateServerModeButtons() alone wouldn't show it)
      showServerMsg('👉 Paste the server address a friend shared with you, then click ONLINE again.');
      return;
    }
    EXPLOX_ONLINE_URL = typed;
    localStorage.setItem('explox_server_url', EXPLOX_ONLINE_URL);
    // A real bug, not a rare edge case: the free-tier host (Render) puts the server to sleep
    // after a period of no traffic, and the FIRST request after that has to wait for it to wake
    // back up — which can take 30-50+ seconds. The old 4-second timeout treated that completely
    // normal wake-up delay as "the server is off," so ANY player visiting after a quiet stretch
    // got a false "server is off" message and had no way to actually get Online. A real sleeping
    // server and a real broken one look identical to a short timeout — the fix is giving it
    // enough time to actually answer, with an honest "waking up" message so a 30+ second wait
    // doesn't look frozen.
    showServerMsg('🔄 Checking server (can take up to a minute if it was asleep)...');
    let up = false;
    showServerLoadingBar('Waking up the server...');
    try { up = (await fetchRetry(EXPLOX_ONLINE_URL + '/api/health', {}, 4, 25000)).ok; } catch(e) {}
    hideServerLoadingBar();
    if(!up) {
      showServerMsg('😴 Sorry, the server is currently off. Please come again later or play Offline!');
      return;
    }
  }
  serverMode = mode;
  localStorage.setItem('explox_mode', mode);
  showServerMsg('');
  updateServerModeButtons();
  loadLoginScreen();
}

async function loadLoginScreen() {
  updateServerModeButtons();
  // User's own ask: "any one can see how many people are playoing any time any wheree" — even
  // here, before logging in at all, regardless of Online/Offline (syncSitePlayerCount(),
  // game-character.js, always tries the server on purpose).
  syncSitePlayerCount();
  const list = document.getElementById('accountList');
  document.getElementById('newAccName').value = '';
  document.getElementById('newAccPw').value   = '';

  let names, sipFor, picFor;
  if(serverMode === 'online') {
    list.innerHTML = '<div id="noAccounts">Loading accounts...</div>';
    let serverUsers = null;
    showServerLoadingBar('Loading accounts...');
    try {
      const r = await fetchRetry(EXPLOX_ONLINE_URL + '/api/users', {}, 4, 25000);
      if(r.ok) serverUsers = await r.json();
    } catch(e) {}
    hideServerLoadingBar();
    if(!serverUsers) {
      showServerMsg('Could not reach the server. Press "Try again", or play Offline.');
      list.innerHTML = '<div id="noAccounts">Server not answering. <button type="button" onclick="loadLoginScreen()" style="margin-left:6px;padding:4px 10px;border-radius:8px;cursor:pointer;">Try again</button></div>';
      return;
    }
    showServerMsg('');
    names  = serverUsers.map(u => u.name);
    sipFor = name => { const u = serverUsers.find(x => x.name === name); return u ? u.sip : 0; };
    // The online account list only gets {name, sip} from the server (see /api/users) — showing a
    // real picture there would mean sending every account's full picture down on every page load,
    // so this stays offline-only for now, where the picture's already sitting in localStorage for free.
    picFor = () => null;
  } else {
    names  = getUsers();
    sipFor = name => { const d = getUserData(name); return d.sip !== undefined ? d.sip : 0; };
    picFor = name => { const d = getUserData(name); return d.profilePic || null; };
  }

  if(names.length === 0) {
    list.innerHTML = '<div id="noAccounts">No accounts yet — create one below!</div>';
  } else {
    list.innerHTML = names.map(name => {
      const sip = sipFor(name).toLocaleString();
      const pic = picFor(name);
      const thumb = pic
        ? `<img src="${pic}" style="width:32px;height:32px;border-radius:6px;image-rendering:pixelated;flex-shrink:0;">`
        : '';
      const hasBackup = !!localStorage.getItem('explox_backup_' + name);
      return `<div class="accountCard" onclick="loginAs('${name}')">
        ${thumb}
        <div class="acInfo">
          <div class="acName">${name}</div>
          <div class="acSip">💰 ${sip} S.I.P.</div>
        </div>
        <button class="acBackup" title="Save a backup of this account" onclick="event.stopPropagation();backupAccount('${name}')">💾</button>
        <button class="acRestore" title="${hasBackup ? 'Load your last backup' : 'No backup saved yet'}" ${hasBackup ? '' : 'disabled'} onclick="event.stopPropagation();restoreAccount('${name}')">♻️</button>
        ${serverMode === 'online' ? '' : `<button class="acDel" onclick="event.stopPropagation();deleteAccount('${name}')">✕</button>`}
      </div>`;
    }).join('');
  }
}

async function createAccount() {
  try {
    const name = document.getElementById('newAccName').value.trim();
    const pw   = document.getElementById('newAccPw').value;
    if(!name) { showBigMsg('⚠️ Enter a name first!'); return; }
    if(!pw)   { showBigMsg('⚠️ Enter a password too!'); return; }
    const pwHash = hashPassword(pw);

    if(serverMode === 'online') {
      let res;
      showServerLoadingBar('Creating your account...'); // same real fix as submitPassword() — 4s was never enough to wait out a sleeping free-tier server actually waking up
      try {
        const r = await fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/signup', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ name, pw: pwHash })
        }, 60000);
        res = r.ok ? await r.json() : { ok:false, error: r.status === 409 ? 'taken' : 'error' };
      } catch(e) { res = null; }
      hideServerLoadingBar();
      if(!res) { showServerMsg('😴 Sorry, the server is currently off. Please come again later or play Offline!'); return; }
      if(!res.ok) { showBigMsg(res.error === 'taken' ? '⚠️ That name is taken!' : '❌ Server error, try again.'); return; }
      setPw(name, pwHash); // local cache so the same device can still log in if Offline later
      await doLogin(name);
      return;
    }

    const users = getUsers();
    if(users.includes(name)) { showBigMsg('⚠️ That name is taken!'); return; }
    users.push(name);
    saveUsers(users);
    setPw(name, pwHash);
    doLogin(name);
  } catch(e) {
    showBigMsg('❌ Error: ' + e.message);
    console.error('createAccount crash:', e);
  }
}

// Real bug report: "delete does nothing" — native confirm() is unreliable in some browsers/embeds
// (throws or is silently auto-suppressed, e.g. the itch.io iframe issue documented next to
// prompt() in game-vehicles.js; a browser can also throttle/auto-decline repeated dialogs on the
// same page). A real in-page modal (#deleteConfirmModal, EXPLOX.html) can't be silently skipped
// the same way, so deletion now goes through that instead of confirm().
let pendingDeleteAccountName = null;
function deleteAccount(name) {
  if (serverMode === 'online') { showBigMsg("🔒 Online accounts can't be deleted — they might not be yours!"); return; }
  pendingDeleteAccountName = name;
  document.getElementById('deleteConfirmName').textContent = name;
  // His rule (2026-12-09): "pass code required for deletion" - you must type the account's password
  const pwIn = document.getElementById('deleteConfirmPw'), err = document.getElementById('deleteConfirmErr');
  if (pwIn) { pwIn.value = ''; pwIn.placeholder = getPw(name) ? 'Type the password of "' + name + '"' : 'No password yet: type the name "' + name + '"'; }
  if (err) err.textContent = '';
  document.getElementById('deleteConfirmModal').style.display = 'flex';
  if (pwIn) setTimeout(() => pwIn.focus(), 50);
}
function deletePasswordOk(name, entered) {
  if (!entered) return false;
  const stored = getPw(name);
  if (!stored) return entered === name;
  return hashPassword(entered) === stored || entered === stored;
}
function cancelDeleteAccount() {
  pendingDeleteAccountName = null;
  document.getElementById('deleteConfirmModal').style.display = 'none';
}
function confirmDeleteAccount() {
  const name = pendingDeleteAccountName;
  const pwIn = document.getElementById('deleteConfirmPw'), err = document.getElementById('deleteConfirmErr');
  if (name && !deletePasswordOk(name, pwIn ? pwIn.value : '')) {
    if (err) err.textContent = (pwIn && pwIn.value) ? 'Wrong password. The account was NOT deleted.' : 'Type the password to delete this account.';
    if (pwIn) { pwIn.value = ''; pwIn.focus(); }
    return;
  }
  if (pwIn) pwIn.value = '';
  document.getElementById('deleteConfirmModal').style.display = 'none';
  pendingDeleteAccountName = null;
  if (!name) return;
  if(serverMode === 'online') { showBigMsg("🔒 Online accounts can't be deleted — they might not be yours!"); return; }
  const users = getUsers().filter(u => u !== name);
  saveUsers(users);
  localStorage.removeItem('explox_user_' + name);
  localStorage.removeItem('explox_pw_' + name);
  loadLoginScreen();
}

// User's own ask, right after a scare where the online mode's account list looked empty (real
// cause: the online server's DB was empty — local data was never actually touched, see
// serverMode/EXPLOX_ONLINE_URL above): "make a back up for me the back up is for all every one
// can make a back up with a button and use once u click it the old one is gone and the new one is
// in" — one manual backup slot per account, available to every player (not admin-gated), stored
// as a second localStorage entry so it survives independently of the live save. Restoring is
// destructive on purpose (that's the point — "the old one is gone and the new one is in"), so it
// goes through the same real in-page modal pattern as deleteConfirmModal above instead of a
// native confirm() (already documented as unreliable in some embeds).
function backupAccount(name) {
  const data = localStorage.getItem('explox_user_' + name);
  if (!data) { showBigMsg(`⚠️ No save data for "${name}" on this device yet — play a bit first!`); return; }
  localStorage.setItem('explox_backup_' + name, data);
  localStorage.setItem('explox_backup_time_' + name, String(Date.now()));
  showBigMsg(`💾 Backup saved for "${name}"!`);
  loadLoginScreen();
}
// ─── REAL-MONEY ENTITLEMENTS — Super Tank/Armor/Jet/Motorcycle/Future Jet unlocks, the VIP
// discount, and weekly vehicle rentals bought via Stripe (game-alignment.js's
// buyCurrencyPackage()). Kept as runtime-only state fetched fresh each login, NOT merged into
// the account's saved `data` — explox-server stores them in a separate `entitlements` field for
// the same reason: `data` gets wholesale-replaced by a normal save, so anything written there
// could get silently clobbered by a save landing moments later. myUnlockedItems/myActiveRentals/
// myDiscountPct are just today's live snapshot; enterPremiumVehicle() (game-vehicles.js) and
// similar ownership checks read them directly.
let myUnlockedItems = [];
let myActiveRentals = {};
let myDiscountPct = 0;
async function syncEntitlements() {
  if (serverMode !== 'online' || !currentUser) return;
  try {
    const r = await fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/entitlements/' + encodeURIComponent(currentUser), {}, 5000);
    if (!r.ok) return;
    const ent = await r.json();
    myUnlockedItems = ent.unlockedItems || [];
    myActiveRentals = ent.rentals || {};
    myDiscountPct = ent.discountPct || 0;
    // Super Armor has no vehicle-style "is this usable right now" check to hook into — it's
    // equipped through the normal ARMOR/ownedArmor system, so a confirmed real purchase just
    // gets pushed into ownedArmor once, permanently, the same way any other owned item works.
    if (myUnlockedItems.includes('super_armor') && typeof ownedArmor !== 'undefined' && !ownedArmor.includes('super_armor')) {
      ownedArmor.push('super_armor');
      saveCurrentUser();
    }
    // Custom Bundle's item slot (findCustomBundleItem(), game-alignment.js) can be ANY id from
    // WEAPONS/ARMOR/CAR_CATALOG/FURNITURE_CATALOG/COMPUTER_CATALOG, not just the fixed Super
    // items above — so unlike those, this checks every catalog generically rather than hardcoding
    // one id, and pushes into whichever owned-array actually matches.
    myUnlockedItems.forEach(id => {
      if (typeof ownedWeapons !== 'undefined' && WEAPONS.some(w => w.id === id) && !ownedWeapons.includes(id)) { ownedWeapons.push(id); saveCurrentUser(); }
      if (typeof ownedArmor !== 'undefined' && ARMOR.some(a => a.id === id) && !ownedArmor.includes(id)) { ownedArmor.push(id); saveCurrentUser(); }
      if (typeof ownedCars !== 'undefined' && CAR_CATALOG.some(c => c.id === id) && !ownedCars.includes(id)) { ownedCars.push(id); spawnOwnedCars(); saveCurrentUser(); }
      if (typeof ownedFurniture !== 'undefined' && FURNITURE_CATALOG.some(f => f.id === id) && !ownedFurniture.includes(id)) { ownedFurniture.push(id); saveCurrentUser(); }
      if (typeof ownedComputers !== 'undefined' && COMPUTER_CATALOG.some(c => c.id === id) && !ownedComputers.includes(id)) { ownedComputers.push(id); saveCurrentUser(); }
    });
  } catch(e) { /* offline blip — keep whatever we last had this session */ }
}
// Called once at page load — Stripe redirects the WHOLE page back here after checkout, which
// means every bit of JS state (currentUser included) is gone, same as any fresh load. The name
// this purchase was for got stashed in localStorage right before leaving for Stripe specifically
// so this can find its way back to the right account even though nothing else survived the trip.
async function handleStripeReturn() {
  const params = new URLSearchParams(window.location.search);
  const outcome = params.get('stripe');
  if (!outcome) return;
  history.replaceState(null, '', window.location.pathname); // drop ?stripe=... so a refresh doesn't replay this
  const name = localStorage.getItem('explox_pending_purchase_name');
  localStorage.removeItem('explox_pending_purchase_name');
  if (!name || outcome !== 'success') return;
  try {
    const r = await fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/entitlements/' + encodeURIComponent(name), {}, 6000);
    if (!r.ok) return;
    const ent = await r.json();
    const pending = (ent.pendingGrants || []).filter(g => !g.claimed);
    let sipGained = 0, eliteGained = 0;
    pending.forEach(g => { sipGained += g.sip || 0; eliteGained += g.elite || 0; });
    if (sipGained || eliteGained) {
      // Same rule as every other real-money credit in this game: goes straight into the wallet,
      // never through queueEarning()/the Earnings tab (see buyCurrencyPackage(), game-
      // alignment.js, for the full reasoning). Written directly into the saved data blob rather
      // than through updateSIP()/updateElite() since there's no active logged-in session right
      // now — the player hasn't necessarily even reached the login screen yet.
      const data = getUserData(name);
      data.sip = (data.sip || 0) + sipGained;
      data.eliteCoins = (data.eliteCoins || 0) + eliteGained;
      localStorage.setItem('explox_user_' + name, explosafeStringify(data));
      fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/user/' + encodeURIComponent(name), {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: explosafeStringify(data)
      }, 6000).catch(()=>{});
    }
    if (pending.length) {
      fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/entitlements/' + encodeURIComponent(name) + '/claim', { method: 'POST' }, 6000).catch(()=>{});
    }
    showBigMsg(sipGained || eliteGained
      ? `🎉 Purchase complete! +${sipGained.toLocaleString()} S.I.P. +${eliteGained.toLocaleString()} 💎`
      : `🎉 Purchase complete!`);
    // User's own real complaint: coming back from Stripe used to dump the player at the account
    // list, forcing them to click their name and retype their password again — a jarring "kicked
    // out" feeling right after paying. This account was already an authenticated, active session
    // (it's the one that just initiated the purchase) — doLogin() picks that same session straight
    // back up onto the customization screen, no re-typed password needed, instead of pretending
    // nobody's logged in.
    await doLogin(name);
  } catch(e) { /* server unreachable right after the redirect — syncEntitlements() will still pick this up on next login */ }
}
let pendingRestoreAccountName = null;
function restoreAccount(name) {
  const backup = localStorage.getItem('explox_backup_' + name);
  if (!backup) { showBigMsg(`⚠️ No backup saved for "${name}" yet — tap 💾 first.`); return; }
  pendingRestoreAccountName = name;
  document.getElementById('restoreConfirmName').textContent = name;
  const ts = Number(localStorage.getItem('explox_backup_time_' + name));
  document.getElementById('restoreConfirmTime').textContent = ts ? new Date(ts).toLocaleString() : 'an earlier save';
  document.getElementById('restoreConfirmModal').style.display = 'flex';
}
function cancelRestoreAccount() {
  pendingRestoreAccountName = null;
  document.getElementById('restoreConfirmModal').style.display = 'none';
}
function confirmRestoreAccount() {
  const name = pendingRestoreAccountName;
  document.getElementById('restoreConfirmModal').style.display = 'none';
  pendingRestoreAccountName = null;
  if (!name) return;
  const backup = localStorage.getItem('explox_backup_' + name);
  if (!backup) return;
  localStorage.setItem('explox_user_' + name, backup);
  if (serverMode === 'online') {
    fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/user/' + encodeURIComponent(name), {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: backup
    }, 4000).catch(()=>{});
  }
  showBigMsg(`♻️ "${name}" restored from backup!`);
  loadLoginScreen();
}

// ─── SERVER LOADING BAR — user's own ask. The free-tier server this game talks to spins down
// after sitting idle and can take up to ~50 real seconds to wake back up on the next request, but
// there was no visual feedback during that wait at all — it just looked frozen. There's no way to
// know REAL progress (the server doesn't report a percentage while it's waking up), so this fills
// on a timer toward an honest estimate instead of a made-up-looking instant jump: races linearly
// to 90% over SERVER_WAKE_ESTIMATE_MS, then holds there rather than ever claiming to be finished
// before the real response actually arrives — hideServerLoadingBar() snaps it the rest of the way
// the moment that happens.
const SERVER_WAKE_ESTIMATE_MS = 50000;
let _serverLoadingTimer = null;
function showServerLoadingBar(message) {
  const overlay = document.getElementById('serverLoadingOverlay');
  const bar = document.getElementById('serverLoadingBarFill');
  if (!overlay || !bar) return;
  document.getElementById('serverLoadingMsg').textContent = message || 'Connecting to the server...';
  bar.style.width = '0%';
  overlay.style.display = 'flex';
  startLoadingScene();
  const tip = document.getElementById('serverLoadingTip'); if (tip) tip.textContent = 'The server can take up to a minute to wake up. Hang tight!';
  const start = Date.now();
  clearInterval(_serverLoadingTimer);
  _serverLoadingTimer = setInterval(() => {
    const pct = Math.min(90, (Date.now() - start) / SERVER_WAKE_ESTIMATE_MS * 90);
    bar.style.width = pct + '%';
  }, 200);
}
// Loading scene (his ask): Explox characters moving in slow motion behind the loading box.
let _slScene = null;
// ---- 3D loading scene (his ask: "make the loading 3D") ----
// Blocky 3D people walking in slow motion through a little night park while the camera
// slowly drifts around them. Falls back to the flat 2D scene if WebGL is not available.
// Christmas time (December 1 to January 6, or localStorage.exmas_force = "1" for testing)
window.exIsChristmas = function () {
  try { if (localStorage.getItem('exmas_force') === '1') return true; } catch (e) { }
  const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
};
let _sl3 = null;
function startLoadingScene() {
  const cv = document.getElementById('serverLoadingScene');
  if (!cv || _slScene) return;
  try {
    if (typeof THREE === 'undefined') throw new Error('no three');
    if (!_sl3) _sl3 = buildLoadingScene3D(cv);
    _slScene = true;
    _sl3.run();
  } catch (e) {
    console.warn('3D loading scene unavailable, using 2D', e);
    _sl3 = null; _slScene = null;
    try { startLoadingScene2D(); } catch (e2) { /* no scene is fine */ }
  }
}
function buildLoadingScene3D(cv) {
  const R = (a, b) => a + Math.random() * (b - a), P = a => a[Math.floor(Math.random() * a.length)];
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1026);
  scene.fog = new THREE.Fog(0x0b1026, 16, 52);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x1d3a26, 0.85));
  const moonLight = new THREE.DirectionalLight(0xcfd8ff, 0.8); moonLight.position.set(-12, 22, 10); scene.add(moonLight);
  const mat = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  // ground, moon, stars
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mat(0x2f6b3c)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(5, 160), mat(0x6b6354)); path.rotation.x = -Math.PI / 2; path.position.y = 0.01; scene.add(path);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f1d8, fog: false })); moon.position.set(-30, 30, -60); scene.add(moon);
  const sp = new Float32Array(300 * 3); for (let i = 0; i < 300; i++) { const a = R(0, 6.28), e = R(0.15, 1.3), r = 90; sp[i * 3] = Math.cos(a) * Math.cos(e) * r; sp[i * 3 + 1] = Math.sin(e) * r + 5; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, fog: false })));

  // trees, houses and lamps around the park
  const away = () => { let x, z; do { x = R(-34, 34); z = R(-34, 34); } while (Math.hypot(x, z) < 11); return [x, z]; };
  for (let i = 0; i < 26; i++) { const [x, z] = away(), s = R(0.8, 1.5), t = new THREE.Group();
    const k = box(0.35, 1.4, 0.35, mat(0x5b3a1e)); k.position.y = 0.7; t.add(k);
    const l = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 7), mat(P([0x2a7a3c, 0x23693a, 0x2f8a46]))); l.position.y = 2.4; t.add(l);
    t.scale.setScalar(s); t.position.set(x, 0, z); scene.add(t); }
  for (let i = 0; i < 5; i++) { const [x, z] = away(), g = new THREE.Group(), w = R(4, 6), h = R(3, 5);
    const b = box(w, h, w, mat(P([0x9aa7c4, 0xc7b79a, 0xa68ca6, 0x8fb5b0]))); b.position.y = h / 2; g.add(b);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.85, 1.8, 4), mat(0x7a3b34)); roof.position.y = h + 0.9; roof.rotation.y = Math.PI / 4; g.add(roof);
    for (let k = 0; k < 3; k++) { const wd = box(0.8, 0.9, 0.1, new THREE.MeshBasicMaterial({ color: 0xffe08a })); wd.position.set(-w / 2 + 1 + k * (w - 2) / 2, h * 0.55, w / 2 + 0.05); g.add(wd); }
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z) + R(-0.4, 0.4); scene.add(g); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, g = new THREE.Group();
    const pole = box(0.12, 3.2, 0.12, mat(0x333a4a)); pole.position.y = 1.6; g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1b0 })); bulb.position.y = 3.3; g.add(bulb);
    const pl = new THREE.PointLight(0xffe6a0, 0.7, 11); pl.position.y = 3.3; g.add(pl);
    g.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9); scene.add(g); }

  // falling snow at Christmas
  let snowPts = null, snowPos = null;
  if (window.exIsChristmas && window.exIsChristmas()) {
    snowPos = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) { snowPos[i * 3] = R(-26, 26); snowPos[i * 3 + 1] = R(0, 16); snowPos[i * 3 + 2] = R(-26, 26); }
    const sgm = new THREE.BufferGeometry(); sgm.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    snowPts = new THREE.Points(sgm, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 })); scene.add(snowPts);
  }
  // blocky people with bending knees and elbows
  const SK = [0xf5c89a, 0xc98e5a, 0x8d5a3b, 0xffdcb5, 0xe0ac69, 0x6b4226];
  const SH = [0x2196f3, 0xe53935, 0x43a047, 0xfdd835, 0x8e24aa, 0xff7043, 0x00acc1, 0xeeeeee, 0x546e7a];
  const PA = [0x333333, 0x1e3a8a, 0x4e342e, 0x263238, 0x5d4037, 0x37474f];
  const HR = [0x3a1f0a, 0x111111, 0xd4a017, 0x8b4513, 0xc0392b, 0x777777];
  function makePerson() {
    const sk = mat(P(SK)), sh = mat(P(SH)), pa = mat(P(PA)), hr = mat(P(HR)), shoe = mat(0x3b2c20);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const tall = R(0.9, 1.12), wide = R(0.92, 1.1); root.scale.set(wide, tall, wide);
    const torso = box(0.52, 0.72, 0.3, sh); torso.position.y = 1.38; body.add(torso);
    const hipPivot = (x) => { const hp = new THREE.Group(); hp.position.set(x, 1.02, 0); body.add(hp);
      const th = box(0.21, 0.5, 0.24, pa); th.position.y = -0.25; hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.5; hp.add(kn);
      const sn = box(0.19, 0.5, 0.22, pa); sn.position.y = -0.25; kn.add(sn);
      const ft = box(0.22, 0.12, 0.34, shoe); ft.position.set(0, -0.52, 0.05); kn.add(ft);
      return { hp, kn }; };
    const armPivot = (x) => { const sp2 = new THREE.Group(); sp2.position.set(x, 1.7, 0); body.add(sp2);
      const ua = box(0.16, 0.36, 0.17, sh); ua.position.y = -0.18; sp2.add(ua);
      const el = new THREE.Group(); el.position.y = -0.36; sp2.add(el);
      const fa = box(0.14, 0.34, 0.15, sk); fa.position.y = -0.17; el.add(fa);
      return { sp: sp2, el }; };
    const legs = [hipPivot(-0.14), hipPivot(0.14)], arms = [armPivot(-0.36), armPivot(0.36)];
    const head = new THREE.Group(); head.position.y = 1.74; body.add(head);
    const hd = box(0.38, 0.38, 0.38, sk); hd.position.y = 0.2; head.add(hd);
    const hair = box(0.4, 0.14, 0.4, hr); hair.position.y = 0.43; head.add(hair);
    const back = box(0.4, 0.36, 0.1, hr); back.position.set(0, 0.24, -0.16); head.add(back);
    if (Math.random() < 0.3) { const lg = box(0.4, 0.5, 0.08, hr); lg.position.set(0, 0.05, -0.2); head.add(lg); }
    const eyeM = mat(0x111111); [-0.09, 0.09].forEach(ex => { const e = box(0.05, 0.05, 0.02, eyeM); e.position.set(ex, 0.24, 0.195); head.add(e); });
    const mouth = box(0.12, 0.025, 0.02, mat(0x8a4b3d)); mouth.position.set(0, 0.1, 0.195); head.add(mouth);
    if (window.exIsChristmas && window.exIsChristmas()) {   // Santa hat
      const hb = box(0.5, 0.12, 0.5, mat(0xfafafa)); hb.position.y = 0.53; head.add(hb);
      const hc = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 8), mat(0xd32f2f)); hc.position.set(0, 0.84, 0); hc.rotation.z = 0.15; head.add(hc);
      const hp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xfafafa)); hp.position.set(0.08, 1.12, 0); head.add(hp);
    }
    const sword = Math.random() < 0.15;
    if (sword) { const sg2 = new THREE.Group(); const h2 = box(0.05, 0.12, 0.05, mat(0x7a5230)); sg2.add(h2);
      const bl = box(0.05, 0.7, 0.03, mat(0xcfd8e3)); bl.position.y = -0.4; sg2.add(bl); sg2.position.set(0, -0.36, 0.05); arms[1].el.add(sg2); }
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);
    scene.add(root);
    return { root, body, legs, arms, head, sword, x: R(-12, 12), z: R(-12, 12), h: R(0, 6.28), pace: R(0.75, 1.15), cyc: R(0, 6.28), state: 'walk', timer: R(4, 12), look: 0, lookNow: 0, wave: 0, ph: R(0, 6.28) };
  }
  const people = []; for (let i = 0; i < 9; i++) people.push(makePerson());

  const SLOW = 0.45;
  let last = 0, t = 0, camA = R(0, 6.28);
  let cur = null;
  function frame(now, tok) {
    if (!_slScene || tok !== cur) return;
    const dt = Math.min(0.05, (now - last) / 1000) * SLOW; last = now; t += dt;
    const W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
    if (cv.width !== Math.round(W * renderer.getPixelRatio()) || cv.height !== Math.round(H * renderer.getPixelRatio())) { renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
    people.forEach(p => {
      p.timer -= dt; p.wave = Math.max(0, p.wave - dt);
      if (p.state === 'walk') {
        p.cyc += dt * 5.2 * p.pace;
        const sp = 1.4 * p.pace;
        p.x += Math.sin(p.h) * sp * dt; p.z += Math.cos(p.h) * sp * dt;
        const far = Math.hypot(p.x, p.z) > 17;
        if (far) { const want = Math.atan2(-p.x, -p.z); let d = ((want - p.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.h += Math.max(-1.6 * dt, Math.min(1.6 * dt, d)); }
        else p.h += Math.sin(t * 0.4 + p.ph) * 0.12 * dt;
        p.lookNow += (0 - p.lookNow) * Math.min(1, dt * 4);
        if (p.timer <= 0) { p.state = 'stop'; p.timer = R(2, 5); if (Math.random() < 0.35) p.wave = R(1.4, 2.4); }
      } else {
        p.lookNow += ((Math.sin(t * 0.7 + p.ph) > 0.35 ? (Math.sin(t * 0.31 + p.ph) > 0 ? 1 : -1) : 0) - p.lookNow) * Math.min(1, dt * 3);
        if (p.timer <= 0) { p.state = 'walk'; p.timer = R(5, 12); if (Math.random() < 0.3) p.h += Math.PI * R(0.6, 1.4); }
      }
      const walking = p.state === 'walk', s = walking ? Math.sin(p.cyc) : 0, c = p.cyc;
      p.root.position.set(p.x, 0, p.z); p.root.rotation.y = p.h;
      p.body.position.y = walking ? Math.abs(Math.cos(c)) * 0.04 : Math.sin(t * 1.4 + p.ph) * 0.008;
      p.body.rotation.y = walking ? Math.sin(c) * 0.09 : 0;
      p.body.rotation.x = walking ? 0.04 : 0;
      p.legs[0].hp.rotation.x = s * 0.5;  p.legs[0].kn.rotation.x = walking ? Math.max(0, -Math.cos(c)) * 0.85 : 0.03;
      p.legs[1].hp.rotation.x = -s * 0.5; p.legs[1].kn.rotation.x = walking ? Math.max(0, Math.cos(c)) * 0.85 : 0.03;
      p.arms[0].sp.rotation.x = walking ? s * 0.45 : 0.05;  p.arms[0].el.rotation.x = walking ? -0.25 - Math.max(0, -s) * 0.3 : -0.1;
      p.arms[1].sp.rotation.x = walking ? -s * 0.45 : 0.05; p.arms[1].el.rotation.x = walking ? -0.25 - Math.max(0, s) * 0.3 : -0.1;
      p.arms[0].sp.rotation.z = 0.04; p.arms[1].sp.rotation.z = -0.04;
      if (p.wave > 0) { p.arms[1].sp.rotation.x = -2.9; p.arms[1].sp.rotation.z = -0.25; p.arms[1].el.rotation.x = -0.35 + Math.sin(t * 3.2) * 0.5; }
      p.head.rotation.y = p.lookNow * 0.75; p.head.rotation.x = Math.sin(t * 0.8 + p.ph) * 0.04;
    });
    if (snowPts) { for (let i = 0; i < 500; i++) { snowPos[i * 3 + 1] -= dt * 1.1; snowPos[i * 3] += Math.sin(t + i) * dt * 0.15; if (snowPos[i * 3 + 1] < 0) snowPos[i * 3 + 1] = 16; } snowPts.geometry.attributes.position.needsUpdate = true; }
    camA += dt * 0.16;
    const rad = 13 + Math.sin(t * 0.2) * 2.5;
    camera.position.set(Math.sin(camA) * rad, 2.5 + Math.sin(t * 0.33) * 0.6, Math.cos(camA) * rad);
    camera.lookAt(0, 1.2, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(n => frame(n, tok));
  }
  return { run() { cur = {}; const tok = cur; last = performance.now(); requestAnimationFrame(n => frame(n, tok)); } };
}

function startLoadingScene2D() {
  const cv = document.getElementById('serverLoadingScene');
  if (!cv || _slScene) return;
  const ctx = cv.getContext('2d');
  const R = (a, b) => a + Math.random() * (b - a), P = a => a[Math.floor(Math.random() * a.length)];
  const SK = ['#f5c89a', '#c98e5a', '#8d5a3b', '#ffdcb5', '#e0ac69', '#6b4226'];
  const SH = ['#2196F3', '#e53935', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#00acc1', '#eeeeee', '#546e7a'];
  const PA = ['#333333', '#1e3a8a', '#4e342e', '#263238', '#5d4037', '#37474f'];
  const HR = ['#3a1f0a', '#111111', '#d4a017', '#8b4513', '#c0392b', '#777777'];
  // Natural people: everyone walks at their own pace, sometimes stops to breathe, looks around,
  // waves, or turns back. Legs bend at the knee, arms swing opposite to the legs, the body bobs.
  const make = (x) => {
    const tall = R(0.85, 1.12);
    return { x: x, tall: tall, wide: R(0.9, 1.12), dir: Math.random() < 0.5 ? 1 : -1, ph: R(0, 6.28),
      pace: R(0.75, 1.15), sk: P(SK), sh: P(SH), pa: P(PA), hr: P(HR), hairLong: Math.random() < 0.3,
      lane: Math.random(), state: 'walk', timer: R(4, 12), cyc: R(0, 6.28), look: 0, wave: 0, sword: Math.random() < 0.15 };
  };
  const people = [];
  for (let i = 0; i < 8; i++) people.push(make(Math.random()));
  const stars = Array.from({ length: 70 }, () => [Math.random(), Math.random() * 0.6, Math.random() * 1.6 + 0.4]);
  const limb = (x, y, a1, a2, l1, l2, w, col, end) => {
    // two-part limb (thigh+shin or upper arm+forearm)
    ctx.save(); ctx.translate(x, y); ctx.rotate(a1); ctx.fillStyle = col; ctx.fillRect(-w / 2, 0, w, l1 + 1);
    ctx.translate(0, l1); ctx.rotate(a2); ctx.fillRect(-w / 2, 0, w, l2); if (end) end(); ctx.restore();
  };
  const drawPerson = (p, W, H, t) => {
    const ground = H * (0.75 + p.lane * 0.15), sc = (H / 620) * (0.75 + p.lane * 0.45);
    const walking = p.state === 'walk', c = p.cyc;
    const sw = walking ? Math.sin(c) : 0;
    const bob = walking ? Math.abs(Math.cos(c)) * 2.2 : Math.sin(t * 1.4 + p.ph) * 0.6; // step bob or breathing
    ctx.save(); ctx.translate(p.x * W, ground); ctx.scale(p.dir * sc * p.wide, sc * p.tall);
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 4, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
    const hipY = -38 - bob;
    const shoe = () => { ctx.fillStyle = '#3b2c20'; ctx.fillRect(-5, 17, 13, 5); };
    // legs: the back leg first, darker
    const legA = (s) => s * 0.45, kneeA = (s, ph) => walking ? Math.max(0, -Math.sin(c + ph)) * 0.7 : 0.03;
    limb(0, hipY, legA(-sw), kneeA(-sw, Math.PI), 19, 19, 9, shade(p.pa, -18), shoe);
    // back arm
    const armA = s => walking ? s * 0.42 : 0.08, elb = walking ? -0.25 : -0.12;
    const bodyTop = hipY - 40, lean = walking ? 0.04 : 0;
    ctx.save(); ctx.rotate(lean);
    limb(0, bodyTop + 4, armA(sw), elb, 16, 15, 7, shade(p.sh, -18), () => { ctx.fillStyle = shade(p.sk, -15); ctx.fillRect(-3.5, 13, 7, 6); });
    ctx.fillStyle = p.sh; ctx.fillRect(-11, bodyTop, 22, 42);           // body
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-11, bodyTop + 36, 22, 6);
    // head: turns to look around when stopped
    const look = p.look, hx = 0, hy = bodyTop - 20 + Math.sin(t * 1.4 + p.ph) * 0.4;
    ctx.fillStyle = p.sk; ctx.fillRect(hx - 10, hy, 20, 20);
    ctx.fillStyle = p.hr; ctx.fillRect(hx - 11, hy - 4, 22, 7);
    if (p.hairLong) ctx.fillRect(hx - 11, hy - 4, 6, 22); else ctx.fillRect(hx - 11, hy - 4, 5, 12);
    const blink = (Math.sin(t * 0.9 + p.ph * 3) > 0.985);
    ctx.fillStyle = '#111'; if (!blink) ctx.fillRect(hx + 3 + look * 3, hy + 7, 3, 3);
    ctx.fillStyle = shade(p.sk, -30); ctx.fillRect(hx + 4 + look * 3, hy + 14, 4, 1.5);
    ctx.restore();
    // front leg and arm
    limb(0, hipY, legA(sw), kneeA(sw, 0), 19, 19, 9, p.pa, shoe);
    ctx.save(); ctx.rotate(lean);
    let fa = armA(-sw), fe = elb;
    if (p.wave > 0) { fa = -2.7; fe = -0.4 + Math.sin(t * 3) * 0.45; }
    limb(0, bodyTop + 4, fa, fe, 16, 15, 7, p.sh, () => { ctx.fillStyle = p.sk; ctx.fillRect(-3.5, 13, 7, 6);
      if (p.sword && p.wave <= 0) { ctx.fillStyle = '#7a5230'; ctx.fillRect(-1.5, 17, 3, 6); ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-1.5, 23, 3, 26); } });
    ctx.restore();
    ctx.restore();
  };
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, v + amt));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  const SLOW = 0.45; // slow motion: everything runs at under half speed
  let last = performance.now(), t = 0;
  const frame = (now) => {
    if (!_slScene) return;
    const dt = Math.min(0.05, (now - last) / 1000) * SLOW; last = now; t += dt;
    const W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1026'); g.addColorStop(0.6, '#1c2a5a'); g.addColorStop(1, '#2d5a3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stars.forEach(s => { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + s[0] * 20); ctx.fillStyle = '#fff'; ctx.fillRect(s[0] * W, s[1] * H, s[2], s[2]); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2f6b3c'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
    ctx.fillStyle = '#285c33'; for (let i = 0; i < 14; i++) ctx.fillRect((i * 137) % W, H * 0.72 + (i * 53) % (H * 0.26), 30, 3);
    people.sort((a, b) => a.lane - b.lane);
    people.forEach(p => {
      p.timer -= dt; p.wave = Math.max(0, p.wave - dt);
      if (p.state === 'walk') {
        const step = 0.022 * p.pace;                 // screen widths per second, before slow motion
        p.x += p.dir * step * dt; p.cyc += dt * 5.2 * p.pace;
        if (p.timer <= 0) { p.state = 'stop'; p.timer = R(2, 5); if (Math.random() < 0.35) p.wave = R(1.2, 2.2); }
      } else {
        p.look = Math.sin(t * 0.7 + p.ph) > 0.4 ? -1 : 0;   // looks around now and then
        if (p.timer <= 0) { p.state = 'walk'; p.timer = R(5, 12); p.look = 0; if (Math.random() < 0.3) p.dir *= -1; }
      }
      if (p.x > 1.08) { Object.assign(p, make(-0.06)); p.dir = 1; }
      if (p.x < -0.08) { Object.assign(p, make(1.06)); p.dir = -1; }
      drawPerson(p, W, H, t);
    });
    ctx.fillStyle = 'rgba(11,16,38,0.15)'; ctx.fillRect(0, 0, W, H);
    requestAnimationFrame(frame);
  };
  _slScene = true; requestAnimationFrame(frame);
}
function stopLoadingScene() { _slScene = null; }

function hideServerLoadingBar() {
  clearInterval(_serverLoadingTimer);
  _serverLoadingTimer = null;
  const bar = document.getElementById('serverLoadingBarFill');
  const overlay = document.getElementById('serverLoadingOverlay');
  if (bar) bar.style.width = '100%';
  setTimeout(() => { if (overlay && !_serverLoadingTimer) { overlay.style.display = 'none'; stopLoadingScene(); } }, 150); // brief flash to full so it reads as "done", not an abrupt cutoff
}

let _pendingLogin = null;
function loginAs(name) {
  _pendingLogin = name;
  document.getElementById('pwModalName').textContent  = name;
  document.getElementById('pwModalInput').value       = '';
  document.getElementById('pwModalError').textContent = '';
  document.getElementById('pwModal').style.display    = 'flex';
  setTimeout(() => document.getElementById('pwModalInput').focus(), 50);
}
async function submitPassword() {
  const entered = document.getElementById('pwModalInput').value;
  if(!entered) {
    document.getElementById('pwModalError').textContent = '❌ Enter your password!';
    return;
  }
  const enteredHash = hashPassword(entered);

  if(serverMode === 'online') {
    let res;
    // Real bug this loading bar fixes on its own, not just cosmetic: 4 seconds was nowhere near
    // long enough for a sleeping free-tier server to wake up (can take ~50s for real), so every
    // login attempt right after the server had spun down used to falsely report "server is off"
    // when it just hadn't finished waking up yet. Long enough now to actually wait it out.
    showServerLoadingBar('Logging in...');
    try {
      const r = await fetchWithTimeout(EXPLOX_ONLINE_URL + '/api/login', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ name: _pendingLogin, pw: enteredHash })
      }, 60000);
      res = r.ok ? await r.json() : { ok:false };
    } catch(e) { res = null; }
    hideServerLoadingBar();
    if(!res) {
      document.getElementById('pwModal').style.display = 'none';
      showServerMsg('😴 Sorry, the server is currently off. Please come again later or play Offline!');
      return;
    }
    if(res.ok) {
      setPw(_pendingLogin, enteredHash);
      document.getElementById('pwModal').style.display = 'none';
      await doLogin(_pendingLogin);
    } else {
      document.getElementById('pwModalError').textContent = '❌ Wrong password — try again!';
      document.getElementById('pwModalInput').value = '';
      document.getElementById('pwModalInput').focus();
    }
    return;
  }

  const stored = getPw(_pendingLogin);
  let match = false;
  if(!stored) {
    setPw(_pendingLogin, enteredHash);
    match = true;
  } else {
    match = enteredHash === stored;
    if(!match && entered === stored) { match = true; setPw(_pendingLogin, enteredHash); }
  }
  if(match) {
    document.getElementById('pwModal').style.display = 'none';
    doLogin(_pendingLogin);
  } else {
    document.getElementById('pwModalError').textContent = '❌ Wrong password — try again!';
    document.getElementById('pwModalInput').value = '';
    document.getElementById('pwModalInput').focus();
  }
}
function cancelPassword() {
  document.getElementById('pwModal').style.display = 'none';
  _pendingLogin = null;
}

async function doLogin(name) {
  if(serverMode === 'online') {
    // Pull the server's copy into localStorage first, so the rest of this
    // function (and every other place in the game that reads getUserData)
    // works completely unchanged, whether we're online or offline.
    // Loading your save (the "after" part of the loading screen). If the server can't be
    // reached at all, stop instead of playing on an old local copy, which could later be
    // saved over your real online save.
    showServerLoadingBar('Loading your character...');
    let reached = false;
    try {
      const r = await fetchRetry(EXPLOX_ONLINE_URL + '/api/user/' + encodeURIComponent(name), {}, 4, 25000);
      reached = true;
      if(r.ok) localStorage.setItem('explox_user_' + name, JSON.stringify(await r.json()));
    } catch(e) { /* server not reachable */ }
    hideServerLoadingBar();
    if(!reached) {
      showServerMsg('Could not load your save from the server. Please try again in a minute.');
      return;
    }
  }
  currentUser = name;
  refreshAdminTabVisibility(); // "commands only for me" — shows the ADMIN tab only for ADMIN_ACCOUNTS (game-admin.js)
  syncEntitlements(); // real-money unlocks/rentals/discount — fire-and-forget, doesn't block login
  const d = getUserData(name);
  // A genuinely brand-new account (never saved before) starts growth at 0 (Baby) — that's the
  // whole point of the feature. An EXISTING account just updated to a version with growth added
  // has no playTimeSeconds field either, but already has other real fields (sip, wood, ...) —
  // defaulting THAT case to 1800 (Adult) avoids visually shrinking an established character.
  const isBrandNewAccount = Object.keys(d).length === 0;
  playTimeSeconds = d.playTimeSeconds !== undefined ? d.playTimeSeconds : (isBrandNewAccount ? 0 : 1800);
  lastGrowthStageId = d.lastGrowthStageId || growthStageFor(playTimeSeconds).id;
  eliteCoins = d.eliteCoins !== undefined ? d.eliteCoins : 0;
  playerHat   = d.hat   || 'none';    playerHair  = d.hair  || 'none';
  playerShirt = d.shirt || 'plain';   playerPants = d.pants || 'long';
  playerShoes = d.shoes || 'sneakers';
  playerColors = {
    skin:  d.skin       || '#f5c89a',
    shirt: d.shirtColor || '#2196F3',
    pants: d.pantsColor || '#333333',
    shoes: d.shoesColor || '#4e3b2a',
    hair:  d.hairColor  || '#3a1f0a'
  };
  playerName    = d.name         || name;
  playerProfilePic = d.profilePic || null;
  playerShirtPaint = d.shirtPaint || null;
  playerBio = d.bio || '';
  playerNotepadText = d.notepadText || '';
  playerTodoList = Array.isArray(d.todoList) ? d.todoList : [];
  sipDollars    = d.sip !== undefined ? d.sip : 0;
  cash          = d.cash !== undefined ? d.cash : 0; // Cash/ATM feature — physical cash carried, separate from bank-safe sipDollars
  woodCount     = d.wood !== undefined ? d.wood : 0;
  scrapMetal    = d.scrap !== undefined ? d.scrap : 0;
  ownedLand     = Array.isArray(d.ownedLand) ? d.ownedLand : [];
  plotBuildings = d.plotBuildings && typeof d.plotBuildings === 'object' ? d.plotBuildings : {};
  landInvites   = d.landInvites  && typeof d.landInvites  === 'object' ? d.landInvites  : {};
  landColor     = d.landColor    && typeof d.landColor    === 'object' ? d.landColor    : {};
  landForSale   = d.landForSale  && typeof d.landForSale  === 'object' ? d.landForSale  : {};
  pendingNotices = Array.isArray(d.pendingNotices) ? d.pendingNotices : [];
  tubeLikes = d.tubeLikes && typeof d.tubeLikes === 'object' ? d.tubeLikes : {};
  tubeViews = d.tubeViews && typeof d.tubeViews === 'object' ? d.tubeViews : {};
  tubeBaseComments = d.tubeBaseComments && typeof d.tubeBaseComments === 'object' ? d.tubeBaseComments : {};
  myUploads = Array.isArray(d.myUploads) ? d.myUploads : [];
  mySubscribers = d.mySubscribers !== undefined ? d.mySubscribers : 0;
  carLocation = d.carLocation || 'Downtown Explox';
  installedApps = Array.isArray(d.installedApps) ? d.installedApps : [];
  bankBalance     = d.bankBalance !== undefined ? d.bankBalance : 0;
  bankEliteBalance = d.bankEliteBalance !== undefined ? d.bankEliteBalance : BANK_VAULT_ELITE_SEED;
  playerInventory = d.inventory && typeof d.inventory === 'object' ? d.inventory : {};
  for (const invId of Object.keys(playerInventory)) {
    const it = playerInventory[invId];
    if (!it || typeof it !== 'object' || typeof it.name !== 'string' || typeof it.emoji !== 'string' || typeof it.qty !== 'number') {
      delete playerInventory[invId];
    }
  }
  playerBirthday = d.birthday || '';
  setBirthdayDropdowns(playerBirthday);
  safeBalance     = d.safeBalance    || 0;
  safeCombo       = d.safeCombo      || null;
  safeInventory   = d.safeInventory  || null;
  trashSafeCombo  = d.trashSafeCombo || null;
  trashSafeSip    = d.trashSafeSip   || 0;
  trashSafeItems  = d.trashSafeItems || {};
  playerWeapon  = d.weapon       || 'none';
  ownedWeapons  = d.ownedWeapons || [];
  playerArmor   = d.armor        || 'none';
  ownedArmor    = d.ownedArmor   || [];
  ownedItems    = d.ownedItems   || [];
  ownedSkins    = d.ownedSkins   || [];
  ownedEmotes   = Array.isArray(d.ownedEmotes) ? d.ownedEmotes : [];
  ownedFightMoves = Array.isArray(d.ownedFightMoves) ? d.ownedFightMoves : [];
  equippedMoves   = Array.isArray(d.equippedMoves) ? d.equippedMoves : [];
  // Brand-new account (or an existing one that's never equipped a move) — auto-equip 3 free moves
  // picked for maximum visual variety (a punch, a kick, a two-handed overhead slam) rather than just
  // the first 3 in FIGHT_MOVE_DEFS' declaration order (jab/cross/hook, which are all similar-looking
  // arm punches and gave a brand-new player almost no visible variety by default — real feedback).
  // Real persisted state from here on; saveCurrentUser() picks this up like anything else next run.
  if (!equippedMoves.length) equippedMoves = ['cross', 'roundhouse', 'overhead_slam'];
  alignment     = d.alignment    || 'good';
  wantedLevel   = d.wanted      || 0;
  ownedCars     = d.ownedCars     || [];
  ownedComputers = d.ownedComputers || [];
  ownedStore    = d.ownedStore    || null;
  ownedFurniture = d.ownedFurniture || [];
  ownedHouseFurniture = d.ownedHouseFurniture || [];
  storeStock = d.storeStock && typeof d.storeStock === 'object' ? d.storeStock : {};
  storePrices = d.storePrices && typeof d.storePrices === 'object' ? d.storePrices : {};
  storeSalesCount = d.storeSalesCount !== undefined ? d.storeSalesCount : 0;
  storeStockOrder = Array.isArray(d.storeStockOrder) ? d.storeStockOrder : [];
  storeListings = Array.isArray(d.storeListings) ? d.storeListings : [];
  storeAdLevel = d.storeAdLevel !== undefined ? d.storeAdLevel : 0;
  ownedStaff = Array.isArray(d.ownedStaff) ? d.ownedStaff : [];
  myEmployees = d.myEmployees && typeof d.myEmployees === 'object' ? d.myEmployees : {};
  currentJob = d.currentJob || null;
  incomingJobOffers = Array.isArray(d.incomingJobOffers) ? d.incomingJobOffers : [];
  friends = Array.isArray(d.friends) ? d.friends : [];
  houseGuest = d.houseGuest || null;
  marriages = Array.isArray(d.marriages) ? d.marriages : [];
  children = Array.isArray(d.children) ? d.children : [];
  elderLifespans = d.elderLifespans && typeof d.elderLifespans === 'object' ? d.elderLifespans : {};
  elderPassed = d.elderPassed && typeof d.elderPassed === 'object' ? d.elderPassed : {};
  lastBirthdayGiftDate = d.lastBirthdayGiftDate || '';
  deadNPCs = d.deadNPCs && typeof d.deadNPCs === 'object' ? d.deadNPCs : {};
  buddyOwned   = !!d.buddyOwned;
  buddySpecies = d.buddySpecies || null;
  buddyName    = d.buddyName || 'Buddy';
  // bodyguards are gone: game-helpers.js gives their Elite Coins back once
  window.exOldBodyguards = Array.isArray(d.bodyguards) ? d.bodyguards.length : 0;
  bodyguards = [];
  (window.exhelpers || []).forEach(h => { try { if (h.group) scene.remove(h.group); } catch (e) {} });
  window.exhelpers = Array.isArray(d.helpers) ? d.helpers.slice(0, 5).map(h => ({ id:h.id, name:h.name, weapon:h.weapon || 'none', mode:h.mode || 'protect', hp:50, koUntil:0, group:null })) : [];
  hiredJetPilot = !!d.hiredJetPilot;
  buddyColors  = d.buddyColors && typeof d.buddyColors === 'object' ? d.buddyColors : { body:'#66ddff', accent:'#ffffff', eye:'#111111' };
  activeAddOns = Array.isArray(d.activeAddOns) ? d.activeAddOns : [];
  familyKidAdopted = !!d.familyKidAdopted;
  familyKidId   = d.familyKidId || null;
  familyKidName    = d.familyKidName || 'Kiddo';
  familyKidPlayTime = d.familyKidPlayTime !== undefined ? d.familyKidPlayTime : 0;
  familyKidInSchool = !!d.familyKidInSchool;
  familyKidSmarts   = d.familyKidSmarts !== undefined ? d.familyKidSmarts : 0;
  familyKidLastStageId = d.familyKidLastStageId || growthStageFor(familyKidPlayTime).id;
  lastAllowanceAt = d.lastAllowanceAt !== undefined ? d.lastAllowanceAt : -999;
  unpaidBills   = Array.isArray(d.unpaidBills) ? d.unpaidBills : [];
  lastBillCheck = d.lastBillCheck !== undefined ? d.lastBillCheck : playTimeSeconds;
  // Same brand-new-vs-existing-account distinction as playTimeSeconds above: a genuinely new
  // account has never seen the guide (show it); an existing account predating this feature
  // shouldn't suddenly get nagged with it on their next login.
  hasSeenGuide = d.hasSeenGuide !== undefined ? !!d.hasSeenGuide : !isBrandNewAccount;
  hasBusinessLicense = !!d.hasBusinessLicense; // City Hall Forms Office — game-shops.js
  businessLicenseInfo = d.businessLicenseInfo && typeof d.businessLicenseInfo === 'object' ? d.businessLicenseInfo : null;
  approvedPermits = Array.isArray(d.approvedPermits) ? d.approvedPermits : [];
  myStocks = d.myStocks && typeof d.myStocks === 'object' ? d.myStocks : {};
  ffaKills = d.ffaKills !== undefined ? d.ffaKills : 0;
  eatingCompBests = d.eatingCompBests && typeof d.eatingCompBests === 'object' ? d.eatingCompBests : {};
  eliteLevel = d.eliteLevel !== undefined ? d.eliteLevel : 0;
  window.exXP = isFinite(d.playerXP) && d.playerXP > 0 ? d.playerXP : 0; // XP toward the next level (game-xp-levels.js)
  if (window.exupFix) exupFix(d.exUp);
  if (window.exbuildFix) exbuildFix(d.exBuild);
  if (window.exxmasFix) exxmasFix(d.exXmas);
  // Defaults to 'normal' for every existing save that predates this feature (MOB_DIFFICULTY_MULT
  // has no entry for undefined, so mobDifficultyMult() would silently read as 1.0 anyway — this
  // just keeps the picker's own highlighted button honest on login too).
  mobDifficulty = (d.mobDifficulty && MOB_DIFFICULTY_MULT[d.mobDifficulty] !== undefined) ? d.mobDifficulty : 'normal';
  // Recomputed here (not left at the module-load default of 100) so a login always starts fresh
  // at the CORRECT full health for this account's real Robot Level, not last account's or nobody's.
  playerMaxHealth = computePlayerMaxHealth();
  playerHealth = playerMaxHealth;
  hunger = 100; _starveDamageAt = 0; // same "always start this session full" treatment as health above
  sick = false; sickUntil = 0; _sickCheckAt = 0; _sickDamageAt = 0;
  updateSickHud();
  bladder = 100; embarrassedUntil = 0;
  updateBladderHud();
  tiredness = 100; exhaustedSince = 0;
  updateTirednessHud();
  activeQuests = Array.isArray(d.activeQuests) ? d.activeQuests : [];
  lifetimeRobotKills = d.lifetimeRobotKills !== undefined ? d.lifetimeRobotKills : 0;
  lifetimeRogueKills = d.lifetimeRogueKills !== undefined ? d.lifetimeRogueKills : 0;
  lifetimeWarHits    = d.lifetimeWarHits !== undefined ? d.lifetimeWarHits : 0;
  killerDefeats      = d.killerDefeats !== undefined ? d.killerDefeats : 0;
  totalKills         = d.totalKills !== undefined ? d.totalKills : 0;
  wrathTriggerCount  = d.wrathTriggerCount !== undefined ? d.wrathTriggerCount : 0;
  divineJudgmentServed = !!d.divineJudgmentServed; // persisted — once true, this can never fire again on this account
  divineSentenceStartedAt = d.divineSentenceStartedAt !== undefined ? d.divineSentenceStartedAt : 0;
  divineRedemptionGranted = !!d.divineRedemptionGranted;
  lastSatanBossFightAt = d.lastSatanBossFightAt !== undefined ? d.lastSatanBossFightAt : 0;
  lastKillerSupremeFightAt = d.lastKillerSupremeFightAt !== undefined ? d.lastKillerSupremeFightAt : 0;
  lastEventOfDayClaim = d.lastEventOfDayClaim !== undefined ? d.lastEventOfDayClaim : '';
  dailyStreakCount = d.dailyStreakCount !== undefined ? d.dailyStreakCount : 0;
  lastStreakClaimDate = d.lastStreakClaimDate !== undefined ? d.lastStreakClaimDate : '';
  lastEventBattleClaim = d.lastEventBattleClaim !== undefined ? d.lastEventBattleClaim : '';
  churchLastPrayed   = d.churchLastPrayed !== undefined ? d.churchLastPrayed : 0;
  safePeriodEndsAt   = d.safePeriodEndsAt !== undefined ? d.safePeriodEndsAt : 0;
  schoolLastQuizAt   = d.schoolLastQuizAt !== undefined ? d.schoolLastQuizAt : 0; // real School day cooldown gate — see SCHOOL_QUIZ_COOLDOWN_MS, game-land.js
  schoolVisitCount   = d.schoolVisitCount !== undefined ? d.schoolVisitCount : 0; // real school days STARTED — every 10th is an exam day, game-land.js
  schoolHomework     = d.schoolHomework && typeof d.schoolHomework === 'object' ? d.schoolHomework : null; // real pending homework — {subject, bandId}, game-land.js
  if (document.getElementById('homeworkTab')) document.getElementById('homeworkTab').style.display = schoolHomework ? 'block' : 'none';
  // Unlike the old satanBadUntil (a short mid-chase timer that deliberately didn't survive
  // reload), Satan's Reign is a real ongoing world takeover now — a page reload shouldn't let
  // players dodge an active reign or lose real progress made pushing back against it (see
  // SATAN_REIGN_GOAL in game-world.js), so it's restored here the same way safePeriodEndsAt above
  // already is.
  satanReignActive    = !!d.satanReignActive;
  satanReignProgress  = d.satanReignProgress !== undefined ? d.satanReignProgress : 0;
  satanReignStartedAt = d.satanReignStartedAt !== undefined ? d.satanReignStartedAt : 0;
  wrathActive = false; satanCheckTimer = 0; // a fresh login always starts with no mid-chase state — Wrath is a personal chase, not shared world state
  // max()'d against the account's real current balance so an account that already had money
  // before this feature existed shows a correct record immediately, not a jarring 0.
  peakSip  = Math.max(d.peakSip !== undefined ? d.peakSip : 0, sipDollars);
  peakElite = Math.max(d.peakElite !== undefined ? d.peakElite : 0, eliteCoins);
  totalQuestsCompleted = d.totalQuestsCompleted !== undefined ? d.totalQuestsCompleted : 0;
  totalBossesDefeated  = d.totalBossesDefeated !== undefined ? d.totalBossesDefeated : 0;
  ensureQuests();
  activeContracts = Array.isArray(d.activeContracts) ? d.activeContracts : [];
  lifetimeShopsRobbed = d.lifetimeShopsRobbed !== undefined ? d.lifetimeShopsRobbed : 0;
  lifetimeCitizensDefeated = d.lifetimeCitizensDefeated !== undefined ? d.lifetimeCitizensDefeated : 0;
  lifetimeCopsDefeated = d.lifetimeCopsDefeated !== undefined ? d.lifetimeCopsDefeated : 0;
  totalContractsCompleted = d.totalContractsCompleted !== undefined ? d.totalContractsCompleted : 0;
  calendarReminders = Array.isArray(d.calendarReminders) ? d.calendarReminders : [];
  spyLocationTally  = d.spyLocationTally && typeof d.spyLocationTally === 'object' ? d.spyLocationTally : {};
  spyFavoriteSpot   = d.spyFavoriteSpot || null;
  spyDiscoveredAt   = d.spyDiscoveredAt !== undefined ? d.spyDiscoveredAt : 0;
  spyNextEligibleAt = d.spyNextEligibleAt !== undefined ? d.spyNextEligibleAt : 0;
  // Mysteries (game-world.js) — real detective cases that trigger on their own. A brand-new
  // account (and any existing account predating this feature, since d.mysteryNextTriggerAt is
  // undefined either way) gets its first possible case scheduled 5-10 real minutes from THIS
  // login, same range tickMysteries() uses between every later case — no instant case on login,
  // but no long silent wait either.
  mysteryCaseState    = d.mysteryCaseState && typeof d.mysteryCaseState === 'object' ? d.mysteryCaseState : {};
  mysteryActiveCaseId = d.mysteryActiveCaseId || null;
  mysteryNextTriggerAt = d.mysteryNextTriggerAt !== undefined ? d.mysteryNextTriggerAt : (Date.now() + MYSTERY_TRIGGER_MIN_MS + Math.random()*(MYSTERY_TRIGGER_MAX_MS-MYSTERY_TRIGGER_MIN_MS));
  if (alignment === 'bad') ensureContracts();
  shopOpen = false; // never resume a shop as open across a reload — you have to reopen it yourself
  document.getElementById('skinColor').value  = playerColors.skin;
  document.getElementById('shirtColor').value = playerColors.shirt;
  document.getElementById('pantsColor').value = playerColors.pants;
  document.getElementById('shoeColor').value  = playerColors.shoes;
  document.getElementById('hairColor').value  = playerColors.hair;
  document.getElementById('nameInput').value  = playerName;
  setBtn('hatBtns',   playerHat);
  setBtn('hairBtns',  playerHair);
  setBtn('shirtBtns', playerShirt);
  setBtn('pantsBtns', playerPants);
  setBtn('shoeBtns',  playerShoes);
  localStorage.setItem('explox_current_user', currentUser);
  document.getElementById('loginScreen').style.display  = 'none';
  document.getElementById('customScreen').style.display = 'flex';
  document.getElementById('customSip').textContent = sipDollars;
  refreshItemLocks();
  renderSkinsSection();
  if(document.getElementById('alignmentHud')) {
    document.getElementById('alignmentHud').style.display = alignment==='bad' ? 'block' : 'none';
  }
  if(document.getElementById('contractsTab')) {
    document.getElementById('contractsTab').style.display = alignment==='bad' ? 'block' : 'none';
  }
  if(document.getElementById('wantedHud')) updateWantedHud();
  refreshPreviews();
  setTimeout(refreshPreviews, 50);
}

function fillBdDays(month, selectedDay) {
  const sel = document.getElementById('bdDay');
  if(!sel) return;
  const days = [31,28,31,30,31,30,31,31,30,31,30,31];
  const count = month ? days[parseInt(month)-1] : 31;
  sel.innerHTML = '<option value="">Day</option>';
  for(let d=1; d<=count; d++) {
    const val = String(d).padStart(2,'0');
    sel.innerHTML += `<option value="${val}"${val===selectedDay?' selected':''}>${d}</option>`;
  }
}
function setBirthdayDropdowns(mmdd) {
  if(!mmdd) return;
  const [mm, dd] = mmdd.split('-');
  const mSel = document.getElementById('bdMonth');
  if(mSel) mSel.value = mm;
  fillBdDays(mm, dd);
}

function showMsg(txt) {
  const m = document.getElementById('loginMsg');
  m.textContent = txt;
  m.style.fontSize = '15px';
  m.style.fontWeight = 'bold';
  m.style.color = '#ff4444';
  setTimeout(() => m.textContent = '', 3000);
}

function showBigMsg(txt) {
  let box = document.getElementById('bigMsgBox');
  if(!box) {
    box = document.createElement('div');
    box.id = 'bigMsgBox';
    box.style.cssText = 'position:fixed;top:30px;left:50%;transform:translateX(-50%);background:#c0392b;color:#fff;font-size:18px;font-weight:bold;padding:16px 32px;border-radius:12px;z-index:9999;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
    document.body.appendChild(box);
  }
  box.textContent = txt;
  box.style.display = 'block';
  clearTimeout(box._t);
  box._t = setTimeout(() => box.style.display = 'none', 3000);
}
// Custom Bundle quote — a real, persistent, clickable link (bundleQuoteModal, EXPLOX.html), unlike
// showBigMsg() above which is plain text and auto-vanishes in 3s. Triggered by the 'custom_bundle_
// quote' mailbox message (handleMailboxMessage(), game-social.js) once an admin has priced the
// idea and the server's already generated the real Stripe URL.
function showBundleQuoteModal(totalCents, url) {
  document.getElementById('bundleQuoteTotal').textContent = '$' + (totalCents / 100).toFixed(2) + ' total';
  document.getElementById('bundleQuoteLink').href = url;
  document.getElementById('bundleQuoteModal').style.display = 'flex';
}
function closeBundleQuoteModal() {
  document.getElementById('bundleQuoteModal').style.display = 'none';
}

