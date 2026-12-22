import { move, inverse, type State } from "../core/state";
export class Playback {
  frames: State[];
  index = 0;
  target = 0;
  playing = false;
  active?: { to: number; token: string; progress: number };
  constructor(
    state: State,
    public path: string[] = [],
  ) {
    this.frames = [state];
    for (const m of path) this.frames.push(move(this.frames.at(-1)!, m));
  }
  get state() {
    return this.frames[this.index];
  }
  seek(i: number) {
    this.playing = false;
    this.active = undefined;
    this.target = this.index = Math.max(0, Math.min(i, this.path.length));
  }
  step(d: number) {
    this.playing = false;
    this.target = Math.max(0, Math.min(this.path.length, this.target + d));
    if (
      this.active &&
      Math.sign(this.active.to - this.index) !==
        Math.sign(this.target - this.index)
    )
      this.active = undefined;
  }
  toggle() {
    if (!this.playing && this.index === this.path.length && !this.active)
      this.seek(0);
    this.playing = !this.playing;
    if (!this.playing) this.target = this.active?.to ?? this.index;
  }
  tick(dt: number) {
    if (!this.active) {
      if (this.playing)
        this.target = Math.min(this.index + 1, this.path.length);
      if (this.target === this.index) {
        this.playing = false;
        return;
      }
      const d = Math.sign(this.target - this.index);
      this.active = {
        to: this.index + d,
        token:
          d > 0 ? this.path[this.index] : inverse(this.path[this.index - 1]),
        progress: 0,
      };
    }
    this.active.progress += dt;
    if (this.active.progress >= 1) {
      this.index = this.active.to;
      this.active = undefined;
      if (this.index === this.path.length) this.playing = false;
    }
  }
}
