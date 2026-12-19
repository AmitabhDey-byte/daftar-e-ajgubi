import { distance, point, walkable, type Position, type RoomId } from './world';

const STEP = .4;
const WIDTH = 26;
const HEIGHT = 17;
const grid = Array.from({ length: WIDTH*HEIGHT }, (_, i) =>
  point((i % WIDTH)*STEP - 5, Math.floor(i/WIDTH)*STEP - 3.2)
);

function clear(room: RoomId, from: Position, to: Position) {
  const steps = Math.max(1,Math.ceil(distance(from,to)/.14));
  for (let i=1; i<=steps; i++) {
    if (!walkable(room,point(from.x+(to.x-from.x)*i/steps,from.z+(to.z-from.z)*i/steps))) return false;
  }
  return true;
}

export function route(room: RoomId, from: Position, to: Position): Position[] {
  if (clear(room,from,to)) return [to];
  const nearest = (p: Position, reachable: boolean) => {
    let index = -1, best = Infinity;
    grid.forEach((node, i) => {
      const gap = distance(p,node);
      if (gap < best && walkable(room,node) && (!reachable || clear(room,p,node))) {
        index=i; best=gap;
      }
    });
    return index;
  };
  const start = nearest(from,true), end = nearest(to,false);
  if (start < 0 || end < 0) return [];
  const previous = new Int16Array(grid.length).fill(-1);
  previous[start] = start;
  const queue = [start];
  for (let head=0; head<queue.length && previous[end]===-1; head++) {
    const i=queue[head], x=i%WIDTH, z=Math.floor(i/WIDTH);
    const neighbors = [[x+1,z],[x-1,z],[x,z+1],[x,z-1]];
    for (const [nx,nz] of neighbors) {
      const next=nz*WIDTH+nx;
      if (nx<0 || nx>=WIDTH || nz<0 || nz>=HEIGHT || previous[next]!==-1 || !clear(room,grid[i],grid[next])) continue;
      previous[next]=i;
      queue.push(next);
    }
  }
  if (previous[end]===-1) return [];
  const path = [grid[end]];
  for (let i=end; i!==start;) { i=previous[i]; path.push(grid[i]); }
  path.reverse();
  if (clear(room,grid[end],to)) path.push(to);
  const simplified: Position[] = [];
  let origin=from, index=0;
  while (index<path.length) {
    let farthest=path.length-1;
    while (farthest>index && !clear(room,origin,path[farthest])) farthest--;
    origin=path[farthest];
    simplified.push(origin);
    index=farthest+1;
  }
  return simplified;
}

export function advance(position: Position, path: Position[], stride: number): {position:Position; path:Position[]} {
  const goal=path[0];
  if (!goal) return {position,path};
  const gap=distance(position,goal);
  if (gap<=stride) return {position:goal,path:path.slice(1)};
  return {position:point(position.x+(goal.x-position.x)*stride/gap,position.z+(goal.z-position.z)*stride/gap),path};
}

export function step(room: RoomId, from: Position, direction: Position, stride: number) {
  const length=distance(point(0,0),direction);
  if (!length) return from;
  const x=direction.x*stride/length, z=direction.z*stride/length;
  const next=point(from.x+x,from.z+z);
  if (clear(room,from,next)) return next;
  for (const slide of [point(from.x+x,from.z),point(from.x,from.z+z)]) {
    if (clear(room,from,slide)) return slide;
  }
  return from;
}
