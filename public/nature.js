// Dusk Clock's five mono voices, rendered at 24 kHz.
class Nature extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targets = new Float32Array(5);
    this.gains = new Float32Array(5);
    this.bass = this.waves = this.previous = this.crackle = this.sample = 0;
    this.port.onmessage = ({data}) => { this.targets = data; };
  }
  process(_, outputs) {
    const out = outputs[0][0], g = this.gains;
    const {sin, cos, PI, random} = Math;
    for (let i = 0; i < out.length; i++) {
      const t = this.sample++ / sampleRate;
      const noise = random()*2-1;
      this.bass += .021*(noise-this.bass);
      this.waves += .139*(noise-this.waves);
      if (random() < 1/3400) this.crackle = .24+random()*.49;
      this.crackle *= .985;
      for (let k=0;k<5;k++) g[k] += (this.targets[k]-g[k])*.002;
      const rain = (noise-this.previous*.53)*.17;
      this.previous = noise;
      const wind = this.bass*(1.28+.49*sin(t*.85)+.31*cos(t*2.15));
      const fire = this.waves*.33+this.crackle*noise;
      const ocean = (this.waves+this.bass)*.65*(.59+.41*cos(.82*t+sin(.24*t)));
      const chirp = t%7.3, pos = chirp%.38;
      const birds = chirp<1.14 && pos<.24
        ? .16*sin(pos*PI/.24)**2*sin(2*PI*(1910*pos+1410*pos*pos)+3*sin(pos*93)) : 0;
      const v = rain*g[0]+wind*g[1]+fire*g[2]+birds*g[3]+ocean*g[4];
      out[i] = Math.max(-.98, Math.min(.98,v))*31000/32768;
    }
    return true;
  }
}
registerProcessor('nature',Nature);
