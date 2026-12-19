import type { EventType, Phase } from '../game/model';
import type { Speaker } from '../story/dialogue';
import type { RoomId } from '../game/world';

type SceneMix = { phase:Phase; room:RoomId; chaos:number; fan:boolean; speaking:boolean };
type Oscillator = { pitch:number; end?:number; duration:number; level:number; wave?:OscillatorType };
type Bed = { gain:GainNode; filter:BiquadFilterNode };
type Bus = 'ambience' | 'music' | 'effects' | 'voices';
type Cue = 'paper' | 'drop' | 'ring' | 'door' | 'keys' | 'clatter' | 'kettle' | 'bell' | 'stamp' | 'footstep' | 'hearing' | 'verdict' | 'acquittal';
const OUTSIDE=new Set<RoomId>(['street','side_lane','tea_stall']);
const PITCH:Record<Speaker,number>={cat:385,kakkeshwar:118,hijibijbij:204,udo:154,budho:132,nyara:177,owl_judge:92};

const FOLEY:Partial<Record<EventType,Cue>>={
  ITEM_TAKEN:'paper',ITEM_RETURNED:'paper',ITEM_DROPPED:'drop',FILE_THROWN:'paper',CHAIR_MOVED:'door',
  TELEPHONE_RINGING:'ring',TELEPHONE_ANSWERED:'drop',TELEPHONE_FALLEN:'clatter',FAN_SWITCHED:'drop',
  FAN_BROKEN:'clatter',CIRCULAR_TYPED:'keys',ARCHIVE_DISTURBED:'clatter',CABINET_CLOSED:'door',
  DOOR_SWITCHED:'door',ROOM_ENTERED:'door',KETTLE_RATTLED:'kettle',RICKSHAW_BELL:'bell',LAMP_TAPPED:'bell',
  DOCKET_FILED:'stamp',BEADS_COUNTED:'keys',TOTAL_CHANGED:'paper',
};

// Original motifs, played as a small reed-and-pluck ensemble.
const MELODY={
  work:[62,-1,65,67,69,-1,67,65,62,-1,64,65,60,-1,57,-1],
  tension:[62,65,68,-1,67,66,65,-1,60,63,66,-1,65,64,62,-1],
  court:[50,-1,57,-1,53,52,50,-1,55,-1,58,-1,57,53,50,-1],
};
const hz=(note:number)=>440*2**((note-69)/12);

export class BureauAudio {
  private context:AudioContext | null=null;
  private output:GainNode | null=null;
  private buses:Record<Bus,GainNode> | null=null;
  private beds:Record<'room'|'rain'|'road'|'fan',Bed> | null=null;
  private noise:AudioBuffer | null=null;
  private timer:number | undefined;
  private volume=.66;
  private enabled=false;
  private effectsOnly=false;
  private visible=true;
  private scene:SceneMix={phase:'ready',room:'reception',chaos:0,fan:true,speaking:false};
  private nextNote=0;
  private nextTexture=0;
  private beat=0;
  private texture=0;

  private background:AudioBufferSourceNode|null=null;
  private backgroundGain:GainNode|null=null;
  private backgroundLoad:Promise<void>|null=null;
  private backgroundEnabled=false;
  private backgroundLevel=.32;

  setBackgroundMusic(enabled:boolean,level:number){
    this.backgroundEnabled=enabled;
    this.backgroundLevel=level;
    this.mixBackgroundMusic();
    if(enabled && this.enabled)void this.startBackgroundMusic();
  }

  private mixBackgroundMusic(){
    if(!this.context || !this.backgroundGain)return;
    const level=this.backgroundEnabled?this.backgroundLevel:0;
    this.backgroundGain.gain.setTargetAtTime(level,this.context.currentTime,.3);
  }

  private async startBackgroundMusic(){
    if(!this.backgroundEnabled || !this.context || !this.output || this.background)return;
    if(this.backgroundLoad)return this.backgroundLoad;
    const ctx=this.context, output=this.output;
    this.backgroundLoad=(async()=>{
      const response=await fetch('/audio/bhootnath-lane.ogg');
      if(!response.ok)throw Error('Bhootnath Lane score unavailable');
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      if(ctx!==this.context)return;
      const gain=ctx.createGain();
      const source=ctx.createBufferSource();
      gain.gain.value=0;
      source.buffer=buffer;
      source.loop=true;
      source.connect(gain).connect(output);
      this.background=source;
      this.backgroundGain=gain;
      this.mixBackgroundMusic();
      source.start();
    })().catch(()=>{/* Speech and the rest of the game still work if the score is unavailable. */});
    await this.backgroundLoad;
    this.backgroundLoad=null;
  }

  private humbaa:Promise<AudioBuffer|null>|null=null;
  private song:AudioBufferSourceNode|null=null;
  private songVersion=0;

  preparePunishment(){
    const ctx=this.context;
    if(ctx && !this.humbaa){
      this.humbaa=fetch('/udo-humbaa.mp3').then(response=>response.arrayBuffer())
        .then(data=>ctx.decodeAudioData(data)).catch(()=>{this.humbaa=null;return null;});
    }
    return this.humbaa;
  }
  async startPunishment(elapsed=0){
    this.stopPunishment();
    const ctx=this.context, master=this.output,version=this.songVersion;
    if(!ctx || !master)return;
    const at=ctx.currentTime,buffer=await this.preparePunishment();
    if(!buffer || version!==this.songVersion)return;
    const now=ctx.currentTime,t=elapsed+now-at;
    if(t>=16)return;
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    source.buffer=buffer;
    source.connect(volume).connect(master);
    volume.gain.setValueAtTime(0,now);
    volume.gain.linearRampToValueAtTime(.69,now+Math.min(.12,(16-t)/3));
    volume.gain.setValueAtTime(.69,now+Math.max((16-t)/3,15.25-t));
    volume.gain.linearRampToValueAtTime(0,now+16-t);
    // The instrumental drops around 8.6 seconds, 1.6 seconds into Udo's scene.
    source.start(now,7+t,16-t);
    this.song=source;
  }
  stopPunishment(){
    this.songVersion++;
    this.song?.stop();
    this.song?.disconnect();
    this.song=null;
  }

  async unlock() {
    if (!this.context) this.createGraph();
    const context=this.context;
    if (!context) return false;
    try {
      await context.resume();
      if (this.context!==context) return false;
      this.enabled=context.state==='running';
      if (this.enabled) {
        this.applyMix();
        this.refreshOutput();
        this.startClock();
        void this.startBackgroundMusic();
      }
      return this.enabled;
    } catch {
      return false;
    }
  }

  private createGraph() {
    if (typeof AudioContext==='undefined') return;
    const ctx=new AudioContext();
    const output=ctx.createGain(), softLimit=ctx.createDynamicsCompressor();
    output.gain.value=0;
    softLimit.threshold.value=-17;
    softLimit.ratio.value=4;
    output.connect(softLimit);
    softLimit.connect(ctx.destination);
    const buses={} as Record<Bus,GainNode>;
    for (const kind of ['ambience','music','effects','voices'] as const) {
      const gain=ctx.createGain();
      gain.connect(output);
      buses[kind]=gain;
    }
    const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=noise.getChannelData(0);
    let seed=1924;
    for (let i=0;i<samples.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      samples[i]=(seed/2147483648-1)*Math.min(1,i/128,(samples.length-i-1)/128);
    }
    const beds={} as NonNullable<BureauAudio['beds']>;
    for (const [name,frequency,type,rate] of [
      ['room',240,'lowpass',.81],['rain',1680,'bandpass',1.1],['road',101,'lowpass',.74],['fan',145,'bandpass',1],
    ] as const) {
      const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
      source.buffer=noise;
      source.loop=true;
      source.playbackRate.value=rate;
      filter.type=type;
      filter.frequency.value=frequency;
      filter.Q.value=.72;
      gain.gain.value=0;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(buses.ambience);
      source.start(0,rate);
      beds[name]={gain,filter};
    }
    const motor=ctx.createOscillator(), motorGain=ctx.createGain(), pulse=ctx.createOscillator(), pulseDepth=ctx.createGain();
    motor.frequency.value=63;
    motor.type='triangle';
    motorGain.gain.value=.14;
    pulse.frequency.value=6.4;
    pulseDepth.gain.value=.052;
    pulse.connect(pulseDepth);
    pulseDepth.connect(motorGain.gain);
    motor.connect(motorGain);
    motorGain.connect(beds.fan.gain);
    motor.start();
    pulse.start();
    this.context=ctx;
    this.output=output;
    this.buses=buses;
    this.beds=beds;
    this.noise=noise;
  }

  speechOutput(){
    if(!this.context)this.createGraph();
    if(!this.context || !this.output)return null;
    return {context:this.context,output:this.output};
  }

  setEnabled(value:boolean) { this.enabled=value; this.refreshOutput(); }
  setEffectsOnly(value:boolean) { this.effectsOnly=value; this.applyMix(); }
  setVisible(value:boolean) {
    this.visible=value;
    this.refreshOutput();
  }
  setVolume(value:number) { this.volume=Math.min(1,Math.max(0,value)); this.refreshOutput(); }
  private refreshOutput() {
    if (!this.context || !this.output) return;
    const audible=this.visible && this.enabled;
    this.output.gain.setTargetAtTime(audible?this.volume:0,this.context.currentTime,.045);
    if (!audible) this.stopClock();
    else this.startClock();
  }

  update(scene:SceneMix) {
    const previous=this.scene;
    this.scene=scene;
    if (previous.phase!==scene.phase || previous.room!==scene.room || previous.chaos!==scene.chaos ||
        previous.fan!==scene.fan || previous.speaking!==scene.speaking) this.applyMix();
    if (previous.phase!==scene.phase) {
      this.beat=0;
      this.nextNote=(this.context?.currentTime ?? 0)+.18;
    }
  }

  private applyMix() {
    if (!this.beds || !this.buses || !this.context) return;
    if(this.effectsOnly){this.buses.ambience.gain.value=0;this.buses.music.gain.value=0;this.buses.voices.gain.value=0;this.buses.effects.gain.value=.8;return;}
    const at=this.context.currentTime, exterior=OUTSIDE.has(this.scene.room);
    const court=this.scene.phase==='hearing' || this.scene.phase==='verdict';
    const shift=this.scene.phase==='shift';
    const nearFan=this.scene.room==='main_hall';
    this.beds.room.gain.gain.setTargetAtTime(exterior || court ? .042 : .18,at,.21);
    this.beds.rain.gain.gain.setTargetAtTime(court ? .013 : exterior ? .25 : .07,at,.29);
    this.beds.road.gain.gain.setTargetAtTime(court ? .014 : exterior ? .36 : .09,at,.30);
    this.beds.fan.gain.gain.setTargetAtTime(shift && this.scene.fan ? (nearFan ? .14 : .022) : 0,at,.18);
    this.beds.fan.filter.frequency.setTargetAtTime(145+this.scene.chaos*.61,at,.23);
    this.buses.ambience.gain.setTargetAtTime(this.scene.speaking ? .64 : .84,at,.10);
    this.buses.music.gain.setTargetAtTime(this.scene.speaking ? .31 : court ? .71 : .57,at,.14);
    this.buses.effects.gain.setTargetAtTime(this.scene.speaking ? .71 : .88,at,.09);
    this.buses.voices.gain.setTargetAtTime(.58,at,.13);
  }

  private startClock() {
    if (this.timer!==undefined || !this.context || !this.enabled || !this.visible) return;
    this.nextNote=this.context.currentTime+.06;
    this.nextTexture=this.context.currentTime+2.8;
    this.timer=window.setInterval(()=>this.schedule(),115);
  }

  private stopClock() {
    if (this.timer!==undefined) window.clearInterval(this.timer);
    this.timer=undefined;
  }

  private schedule() {
    if(this.effectsOnly)return;
    if (!this.audible() || !this.context) return;
    const at=this.context.currentTime;
    const court=this.scene.phase==='hearing' || this.scene.phase==='verdict';
    const theme=court?'court':this.scene.chaos>=30?'tension':'work';
    const stride=court ? .43 : theme==='tension' ? .30 : .38;
    if (this.nextNote<at) this.nextNote=at+.02;
    while (this.nextNote<at+.16) {
      const note=MELODY[theme][this.beat%16];
      if (note>0 && this.scene.phase!=='ready') {
        this.tone('music',{pitch:hz(note),duration:stride*.69,level:court ? .041 : .035,wave:'triangle'},this.nextNote);
        this.tone('music',{pitch:hz(note+12),end:hz(note+12)*.998,duration:stride*.34,level:.008},this.nextNote);
        if (this.beat%4===0) this.tone('music',{pitch:hz(note-19),duration:stride*.92,level:.041,wave:'triangle'},this.nextNote);
        if (this.beat%4===2) this.hush('music',960,.046,.035,this.nextNote,.28);
      }
      this.nextNote+=stride;
      this.beat++;
    }
    if (this.nextTexture>at || this.scene.phase!=='shift') return;
    const variant=this.texture++%5;
    if (OUTSIDE.has(this.scene.room)) {
      // Filtered syllables evoke a vendor’s call without recorded speech.
      if (variant%2===0) {
        this.tone('ambience',{pitch:227,end:288,duration:.33,level:.023,wave:'triangle'},at,.46);
        this.tone('ambience',{pitch:271,end:186,duration:.37,level:.018,wave:'triangle'},at+.37,.46);
        this.hush('ambience',650,.70,.085,at,.45);
      } else this.tone('ambience',{pitch:149,end:107,duration:.55,level:.017},at,-.47);
    } else if (variant!==4) {
      for (let i=0;i<4+variant;i++) this.hush('ambience',1150,.035,.047,at+i*.087,-.47);
    } else {
      this.tone('ambience',{pitch:342,end:311,duration:.85,level:.014},at,.56);
      this.tone('ambience',{pitch:354,end:327,duration:.67,level:.012},at+.2,-.48);
    }
    this.nextTexture=at+4.9+variant*1.3;
  }

  private audible() { return this.enabled && this.visible && this.context?.state==='running'; }

  private envelope(source:AudioNode,bus:Bus,at:number,duration:number,level:number,pan:number) {
    const ctx=this.context!, gain=ctx.createGain();
    const panner=ctx.createStereoPanner();
    panner.pan.value=Math.max(-.8,Math.min(.8,pan));
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level),at+Math.min(.018,duration*.28));
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(gain);
    gain.connect(panner);
    panner.connect(this.buses![bus]);
    return ()=>{ source.disconnect(); gain.disconnect(); panner.disconnect(); };
  }

  private tone(bus:Bus,voice:Oscillator,at:number,pan=0) {
    const ctx=this.context!, osc=ctx.createOscillator();
    osc.type=voice.wave ?? 'sine';
    osc.frequency.setValueAtTime(voice.pitch,at);
    if (voice.end) osc.frequency.exponentialRampToValueAtTime(voice.end,at+voice.duration);
    osc.onended=this.envelope(osc,bus,at,voice.duration,voice.level,pan);
    osc.start(at);
    osc.stop(at+voice.duration+.018);
  }

  private hush(bus:Bus,frequency:number,duration:number,level:number,at:number,pan=0) {
    const ctx=this.context!, source=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    source.buffer=this.noise;
    filter.type='bandpass';
    filter.frequency.value=frequency;
    filter.Q.value=.75;
    source.connect(filter);
    const release=this.envelope(filter,bus,at,duration,level,pan);
    source.onended=()=>{ source.disconnect(); release(); };
    source.start(at,(frequency%367)*.002);
    source.stop(at+duration+.018);
  }

  say(speaker:Speaker,pan=0) {
    if (!this.audible() || !this.context) return;
    const at=this.context.currentTime+.015, pitch=PITCH[speaker];
    if (speaker==='cat') {
      this.tone('voices',{pitch,end:610,duration:.14,level:.072,wave:'triangle'},at,pan);
      this.tone('voices',{pitch:540,end:265,duration:.22,level:.053,wave:'triangle'},at+.12,pan);
      return;
    }
    this.tone('voices',{pitch,end:pitch*.86,duration:.15,level:.043,wave:'triangle'},at,pan);
    this.tone('voices',{pitch:pitch*1.23,end:pitch*.97,duration:.11,level:.031,wave:'triangle'},at+.13,pan);
    this.hush('voices',pitch*5.3,.16,.044,at+.015,pan);
  }

  event(type:EventType,pan=0) {
    const cue=FOLEY[type];
    if (cue) this.play(cue,pan);
  }

  play(cue:Cue,pan=0) {
    if (!this.audible() || !this.context) return;
    const at=this.context.currentTime+.015;
    const tone=(pitch:number,duration:number,level:number,offset=0,end?:number,wave?:OscillatorType)=>
      this.tone('effects',{pitch,end,duration,level,wave},at+offset,pan);
    const noise=(frequency:number,duration:number,level:number,offset=0)=>
      this.hush('effects',frequency,duration,level,at+offset,pan);
    switch (cue) {
      case 'paper': noise(1750,.19,.18); noise(3030,.14,.11,.076); break;
      case 'drop': noise(520,.17,.20); tone(142,.15,.076,0,78); break;
      case 'ring':
        for (let i=0;i<2;i++) {
          tone(697,.28,.095,i*.39,681,'triangle');
          tone(1055,.24,.051,i*.39,1037);
        }
        break;
      case 'door': noise(340,.41,.24); tone(126,.27,.07,.016,82,'triangle'); noise(650,.09,.14,.31); break;
      case 'keys':
        for (let i=0;i<5;i++) { noise(1480+i*130,.045,.15,i*.085); tone(470+i*21,.041,.022,i*.085); }
        tone(930,.21,.045,.44);
        break;
      case 'clatter': noise(820,.19,.23); noise(1650,.31,.105,.087); tone(227,.29,.087,0,77,'triangle'); tone(414,.15,.045,.16,175); break;
      case 'footstep': noise(370,.09,.107); tone(133,.093,.036,0,85); break;
      case 'stamp': noise(390,.14,.19); tone(102,.16,.11,0,68,'triangle'); tone(397,.19,.043,.08); break;
      case 'kettle': noise(2240,.25,.117); tone(443,.30,.061,.05,559); break;
      case 'bell': tone(846,.51,.081); tone(1493,.32,.035); break;
      case 'hearing':
        noise(250,.15,.25);
        tone(95,.19,.18,0,68,'triangle');
        tone(247,.85,.10,.17); tone(371,.76,.056,.17); tone(735,.73,.036,.18);
        tone(185,.64,.071,.55); tone(277,.65,.042,.55);
        break;
      case 'acquittal':
      case 'verdict': {
        const notes=cue==='acquittal'?[57,62,66,69]:[62,61,57,50];
        notes.forEach((note,i)=>tone(hz(note),i===3 ? .56 : .26,.069,i*.14,undefined,'triangle'));
        noise(420,.15,.16,.41);
        break;
      }
    }
  }

  dispose() {
    this.background?.stop();
    this.background?.disconnect();
    this.backgroundGain?.disconnect();
    this.background=null;
    this.backgroundGain=null;
    this.stopPunishment();
    this.humbaa=null;
    this.stopClock();
    if (this.context && this.context.state!=='closed') void this.context.close().catch(()=>{});
    this.context=null;
    this.enabled=false;
  }
}
