export class AudioDirector {
  constructor(){this.ctx=null;this.master=null;this.started=false;}
  start(){
    if(this.started)return;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.24;this.master.connect(this.ctx.destination);
    const low=this.ctx.createOscillator(),lowGain=this.ctx.createGain(),slow=this.ctx.createOscillator(),mod=this.ctx.createGain();
    low.type="sine";low.frequency.value=46;lowGain.gain.value=.13;
    slow.frequency.value=.09;mod.gain.value=.035;slow.connect(mod);mod.connect(lowGain.gain);low.connect(lowGain);lowGain.connect(this.master);
    low.start();slow.start();this.started=true;
  }
  tone(freq=240,duration=.16,wave="sine",volume=.18){
    if(!this.ctx)return;const now=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=wave;o.frequency.setValueAtTime(freq,now);g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);
    o.connect(g);g.connect(this.master);o.start(now);o.stop(now+duration);
  }
  pickup(){this.tone(620,.08,"triangle",.12);setTimeout(()=>this.tone(880,.12,"triangle",.1),70);}
  power(){this.tone(58,.8,"sawtooth",.2);setTimeout(()=>this.tone(110,.55,"sine",.12),160);}
  error(){this.tone(92,.2,"square",.1);}
  scare(){this.tone(42,1.1,"sawtooth",.2);}
  tvBroadcast(){
    if(!this.ctx)return;
    this.tone(38,1.2,"sawtooth",.16);
    for(let i=0;i<7;i++)setTimeout(()=>this.tone(150+Math.random()*950,.08,"square",.035),i*170);
    setTimeout(()=>this.tone(520,.35,"sine",.09),1350);
    setTimeout(()=>this.tone(260,.45,"sine",.08),1850);
  }
  tvOff(){this.tone(72,.55,"square",.13);setTimeout(()=>this.tone(28,.9,"sine",.08),120);}
  investigation(kind){
    const patterns={
      metal:[[96,.16,"metallic"],[68,.24,"square"]],
      relay:[[180,.1,"square"],[360,.12,"triangle"],[120,.2,"sine"]],
      speaker:[[520,.22,"sine"],[410,.3,"sine"],[250,.4,"triangle"]],
      reel:[[74,.22,"sawtooth"],[148,.18,"square"],[296,.28,"triangle"]]
    };
    const sequence=patterns[kind]||patterns.metal;
    sequence.forEach(([freq,duration,wave],i)=>setTimeout(()=>this.tone(freq,duration,wave==="metallic"?"triangle":wave,.09),i*145));
  }
  announcement(){this.tone(440,.12,"sine",.08);setTimeout(()=>this.tone(330,.18,"sine",.07),180);}
}
