export interface Transition {
  id: number;
  fromId: number;
  toId: number;
  label: string | null;
}

export interface StagePosition {
  id: number;
  x: number;
  y: number;
}
