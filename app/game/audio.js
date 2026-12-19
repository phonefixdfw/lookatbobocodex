const TEMPO=82;
// Both skill levels start at the same relaxed pace, then reach 2.25 times
// the previous 168 BPM finale for a tense but readable sprint to the finish.
const MAX_TEMPO=378;
const RAMP_SECONDS=90;
const MUSIC_LEVEL=.88;
const phrase=[62,65,69,72,74,72,69,65, 67,70,74,77,76,74,70,67, 65,69,72,76,74,72,67,69, 62,65,69,72,69,65,64,62];
const roots=[50,55,53,50];
const toHz=note=>440*2**((note-69)/12);
const voiceLines={
  shout:{file:'look',speech:'Look at Bobo!'},
  dag:{file:'dag',speech:'Dag!'},
  merica:{file:'merica',speech:'Merica!'},
  loser:{file:'loser',speech:'Loser!'},
  win:{file:'win'},
};

const voiceURL=kind=>new URL('../assets/'+voiceLines[kind].file+'.wav',import.meta.url);

export function makeAudio(musicEnabled=true, muted=false) {
  let audio=null,master=null,musicBus=null,voiceBus=null,fxBus=null,musicDelay=null,
    musicWet=null,musicFeedback=null,active=false,timer=null,
    note=0,next=0,progress=0,rampSeconds=RAMP_SECONDS,volume=.65,music=musicEnabled,voice=true;
  const samples=new Map();
  const loading=new Map();
  const events=[];
  const voices=new Set();
  const musicSources=new Set();
  const contextClass=globalThis.AudioContext??globalThis.webkitAudioContext;
  const noteLog=(kind)=>{events.push(kind); if(events.length>128)events.shift();};

  function fetchVoice(kind){
    if(!audio || loading.has(kind))return;
    loading.set(kind, fetch(voiceURL(kind))
      .then(response=>response.ok?response.arrayBuffer():Promise.reject(Error('voice sample missing')))
      .then(bytes=>audio.decodeAudioData(bytes))
      .then(buffer=>samples.set(kind,buffer))
      .catch(()=>{}));
  }

  function unlock(){
    if(muted||!contextClass)return;
    if(!audio){
      audio=new contextClass();
      master=audio.createGain();master.gain.value=volume;
      const limiter=audio.createDynamicsCompressor();
      limiter.threshold.value=-11;limiter.knee.value=16;limiter.ratio.value=5;
      limiter.attack.value=.006;limiter.release.value=.16;
      // Keep a final gain node before the destination so browser diagnostics
      // can tap the complete mix without bypassing the limiter.
      const output=audio.createGain();output.gain.value=1;
      master.connect(limiter);limiter.connect(output);output.connect(audio.destination);
      musicBus=audio.createGain();musicBus.gain.value=0;musicBus.connect(master);
      // A short, quiet echo gives the synthetic instruments some room without
      // washing out the recorded voice lines.
      musicDelay=audio.createDelay(.8);musicDelay.delayTime.value=.22;
      musicFeedback=audio.createGain();musicFeedback.gain.value=.19;
      musicWet=audio.createGain();musicWet.gain.value=.17;
      musicBus.connect(musicDelay);musicDelay.connect(musicFeedback);
      musicFeedback.connect(musicDelay);musicDelay.connect(musicWet);musicWet.connect(master);
      fxBus=audio.createGain();fxBus.gain.value=1;fxBus.connect(master);
      voiceBus=audio.createGain();voiceBus.gain.value=voice?1:0;
      const voiceFilter=audio.createBiquadFilter();
      voiceFilter.type='lowpass';voiceFilter.frequency.value=11500;voiceFilter.Q.value=.35;
      voiceBus.connect(voiceFilter);voiceFilter.connect(master);
      audio.addEventListener('statechange',syncMusic);
      for(const kind of Object.keys(voiceLines))fetchVoice(kind);
    }
    audio.resume().catch(()=>{});
  }

  function pluck(midi,start,duration,level,bus,wave='triangle'){
    const osc=audio.createOscillator(), env=audio.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(toHz(midi),start);
    const gain=env.gain;
    gain.setValueAtTime(.0001,start);
    gain.exponentialRampToValueAtTime(level,start+.017);
    gain.exponentialRampToValueAtTime(.001,start+duration);
    osc.connect(env);env.connect(bus);osc.start(start);osc.stop(start+duration+.01);
    if(bus===musicBus)musicSources.add(osc);
    osc.onended=()=>{musicSources.delete(osc);env.disconnect();osc.disconnect();};
  }

  function pad(midi,start,duration,level){
    const osc=audio.createOscillator(), env=audio.createGain(), filter=audio.createBiquadFilter();
    osc.type='sine';osc.frequency.setValueAtTime(toHz(midi),start);
    filter.type='lowpass';filter.frequency.setValueAtTime(1450,start);filter.Q.value=.7;
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(level,start+.22);
    env.gain.setTargetAtTime(.0001,start+duration-.32,.22);
    osc.connect(filter);filter.connect(env);env.connect(musicBus);
    osc.start(start);osc.stop(start+duration+.55);
    musicSources.add(osc);
    osc.onended=()=>{musicSources.delete(osc);env.disconnect();filter.disconnect();osc.disconnect();};
  }

  function kick(start,level=.075){
    const osc=audio.createOscillator(),env=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(125,start);
    osc.frequency.exponentialRampToValueAtTime(46,start+.13);
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(level,start+.006);
    env.gain.exponentialRampToValueAtTime(.001,start+.19);
    osc.connect(env);env.connect(musicBus);osc.start(start);osc.stop(start+.21);
    musicSources.add(osc);
    osc.onended=()=>{musicSources.delete(osc);env.disconnect();osc.disconnect();};
  }

  function shimmer(start,level=.018){
    const osc=audio.createOscillator(),env=audio.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(2800,start);
    osc.frequency.exponentialRampToValueAtTime(1600,start+.065);
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(level,start+.004);
    env.gain.exponentialRampToValueAtTime(.001,start+.075);
    osc.connect(env);env.connect(musicBus);osc.start(start);osc.stop(start+.09);
    musicSources.add(osc);
    osc.onended=()=>{musicSources.delete(osc);env.disconnect();osc.disconnect();};
  }

  function snare(start,level=.028){
    const osc=audio.createOscillator(),env=audio.createGain(),filter=audio.createBiquadFilter();
    osc.type='square';osc.frequency.setValueAtTime(185,start);
    filter.type='highpass';filter.frequency.setValueAtTime(900,start);filter.Q.value=.55;
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(level,start+.004);
    env.gain.exponentialRampToValueAtTime(.001,start+.095);
    osc.connect(filter);filter.connect(env);env.connect(musicBus);osc.start(start);osc.stop(start+.11);
    musicSources.add(osc);
    osc.onended=()=>{musicSources.delete(osc);env.disconnect();filter.disconnect();osc.disconnect();};
  }

  function organ(midi,start,duration,level){
    const filter=audio.createBiquadFilter();
    filter.type='lowpass';filter.frequency.setValueAtTime(1750,start);filter.Q.value=.45;
    const envelope=audio.createGain();
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(level,start+.045);
    envelope.gain.setTargetAtTime(.0001,start+duration-.28,.20);
    filter.connect(envelope);envelope.connect(musicBus);
    const oscillators=[];
    for(const [tone,detune] of [[midi,-5],[midi+12,3],[midi+19,7]]){
      const osc=audio.createOscillator();
      osc.type='square';osc.frequency.setValueAtTime(toHz(tone),start);osc.detune.value=detune;
      osc.connect(filter);osc.start(start);osc.stop(start+duration+.42);
      oscillators.push(osc);musicSources.add(osc);
      osc.onended=()=>musicSources.delete(osc);
    }
    oscillators.at(-1).onended=()=>{
      for(const osc of oscillators)musicSources.delete(osc);
      envelope.disconnect();filter.disconnect();
    };
  }

  function stopMusicSources(){
    for(const source of musicSources){try{source.stop();}catch{/* already ended */}}
    musicSources.clear();
  }

  function schedule(){
    const now=audio.currentTime;
    const urgency=Math.min(1,progress/Math.max(1,rampSeconds));
    const tempo=TEMPO+(MAX_TEMPO-TEMPO)*urgency;
    const beatNow=60/tempo;
    const intensity=.62+urgency*1.18;
    if(next<now)next=now+.03;
    while(next < now+.18){
      const step=note%32;
      pluck(phrase[step],next,beatNow*(step%2?.75:.55),.18*intensity,musicBus);
      if(step%4===0){
        const root=roots[Math.floor(step/8)];
        pluck(root+(step%8?7:0),next,beatNow*1.7,.17*intensity,musicBus,'sine');
        pluck(root-12,next,beatNow*.72,.105*intensity,musicBus,'sawtooth');
      }
      if(step%8===4)pluck(phrase[step]-12,next+.09,beatNow*.85,.066*intensity,musicBus);
      if(step%8===0){
        const root=roots[Math.floor(step/8)];
        pad(root, next, beatNow*3.8, .038*intensity);
        pad(root+7, next, beatNow*3.8, .024*intensity);
        if(urgency>.18)organ(root,next,beatNow*3.6,.018+urgency*.075);
      }
      if(step%2===0)kick(next,(.035+urgency*.095)*intensity);
      else if(urgency>.18)shimmer(next,(.006+urgency*.020)*intensity);
      if(urgency>.34 && step%4===2)snare(next,(.012+urgency*.040)*intensity);
      if(urgency>.72 && step%4===0)kick(next+beatNow*.25,.045*intensity);
      note++;next+=beatNow*.5;
      noteLog('midi');
    }
  }
  function syncMusic(){
    if(!audio)return;
    const playing=active && music && audio.state==='running';
    if(playing===(timer!==null))return;
    const now=audio.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(playing?MUSIC_LEVEL:0,now,.02);
    if(musicWet)musicWet.gain.setTargetAtTime(playing?.17:0,now,.015);
    if(musicFeedback)musicFeedback.gain.setTargetAtTime(playing?.19:0,now,.015);
    if(playing){
      next=now+.03;
      schedule();
      timer=setInterval(schedule,65);
    }else{
      clearInterval(timer);timer=null;
      stopMusicSources();
    }
  }

  function speak(kind){
    if(!active && kind!=='win')return;
    noteLog(kind);
    if(!voice || muted)return;
    unlock();
    const sample=samples.get(kind);
    if(sample){
      const source=audio.createBufferSource();
      const envelope=audio.createGain();
      source.buffer=sample;source.connect(envelope);envelope.connect(voiceBus);
      const delayed=kind==='shout'?0:kind==='merica'?.08:kind==='win'?.88:.28;
      if(kind==='shout'){
        for(const old of voices){try{old.stop();}catch{/* already ended */}}
        voices.clear();
      }
      const when=audio.currentTime+delayed;
      const shoutGain=kind==='shout'?1.12:1;
      envelope.gain.setValueAtTime(.0001,when);
      envelope.gain.exponentialRampToValueAtTime(shoutGain,when+.012);
      envelope.gain.setValueAtTime(.9*shoutGain,when+Math.max(.02,sample.duration-.075));
      envelope.gain.exponentialRampToValueAtTime(.0001,when+sample.duration);
      source.start(when);
      voices.add(source);
      source.onended=()=>{voices.delete(source);source.disconnect();envelope.disconnect();};
    }else if(kind==='win'){
      const ending=new Audio(voiceURL(kind));
      ending.volume=volume;
      ending.play().catch(()=>{});
    }else if(globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance){
      const speech=new SpeechSynthesisUtterance(voiceLines[kind].speech);
      speech.voice=speechSynthesis.getVoices().find(v=>/Samantha|Karen|female/i.test(v.name))??null;
      speech.lang='en-US'; speech.rate=.91; speech.volume=volume;
      speechSynthesis.speak(speech);
    }
  }

  function reward(kind){
    noteLog('effect:'+kind);
    if(!audio||muted)return;
    const start=audio.currentTime;
    if(kind==='patriot'){
      const brass=audio.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.65,.48,.32,.17,.09]));
      for(const [offset,pitch,length] of [[0,67,.13],[.16,72,.14],[.34,76,.24],[.65,74,.16],[.88,79,.26],[1.2,84,.8]]){
        const horn=audio.createOscillator(),env=audio.createGain();
        const when=start+offset;
        horn.setPeriodicWave(brass);
        horn.frequency.setValueAtTime(toHz(pitch),when);
        env.gain.setValueAtTime(0,when);
        env.gain.linearRampToValueAtTime(.16,when+.035);
        env.gain.linearRampToValueAtTime(.11,when+length*.7);
        env.gain.linearRampToValueAtTime(0,when+length);
        horn.connect(env);env.connect(fxBus);
        horn.start(when);horn.stop(when+length);
        horn.onended=()=>{horn.disconnect();env.disconnect();};
      }
      [67,72,76,79,84].forEach((tone,i)=>pluck(tone,start+.12+i*.09,.55,.036,fxBus,'triangle'));
      return;
    }
    const tones=kind==='dag'?[55,49,43]:kind==='win'?[67,72,76,79,84]:[69,74,81,86];
    tones.forEach((tone,i)=>pluck(tone,start+.045*i,kind==='dag'?.32:.25,.078,fxBus,kind==='dag'?'sawtooth':'sine'));
    if(kind==='dag'){
      const buzz=audio.createOscillator(),env=audio.createGain();
      buzz.type='square';buzz.frequency.setValueAtTime(toHz(49),start);
      buzz.frequency.exponentialRampToValueAtTime(toHz(32),start+.32);
      env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(.055,start+.01);
      env.gain.exponentialRampToValueAtTime(.001,start+.34);
      buzz.connect(env);env.connect(fxBus);buzz.start(start);buzz.stop(start+.36);
      buzz.onended=()=>{buzz.disconnect();env.disconnect();};
    }
  }

  return {unlock,speak,reward,
    setProgress(seconds,roundSeconds=RAMP_SECONDS){
      progress=Math.max(0,Number(seconds)||0);
      rampSeconds=Math.max(1,Number(roundSeconds)||RAMP_SECONDS);
    },
    settings(values){
      volume=values.volume;voice=values.voice;music=values.music;active=values.active;
      if(audio){
        master.gain.setTargetAtTime(volume,audio.currentTime,.02);
        voiceBus.gain.setTargetAtTime(voice?1:0,audio.currentTime,.02);
      }
      syncMusic();
    },
    status(){return {events:[...events],loaded:[...samples.keys()],music,voice,active,notes:note};},
  };
}
