/** Reciprocal doorways, in local metres, for the preserved room sets. */
type Portal={to:string;at:[number,number];yaw:number;width?:number;clearance?:number;level?:number};
export const BUILDING:Record<string,Portal[]>={
  street:[{to:'reception',at:[0,-3.32],yaw:0,width:1.65},{to:'side_lane',at:[-5.5,-1.6],yaw:Math.PI/2},{to:'tea_stall',at:[5.5,2.7],yaw:-Math.PI/2}],
  reception:[{to:'street',at:[4.55,3.55],yaw:Math.PI,width:1.65},{to:'corridor',at:[4.5,-3.44],yaw:0}],
  corridor:[{to:'reception',at:[-3.65,-3.46],yaw:0},{to:'main_hall',at:[-5.5,-1.5],yaw:Math.PI/2},{to:'accounting',at:[5.5,2.4],yaw:-Math.PI/2},{to:'archive',at:[-.65,3.55],yaw:Math.PI},{to:'directors_room',at:[.2,-3.46],yaw:0},{to:'upper_hall',at:[4.85,3.55],yaw:Math.PI,level:3.3}],
  main_hall:[{to:'corridor',at:[4.55,3.55],yaw:Math.PI}],
  accounting:[{to:'corridor',at:[-4.55,3.55],yaw:Math.PI}],
  archive:[{to:'corridor',at:[4.55,3.55],yaw:Math.PI}],
  directors_room:[{to:'corridor',at:[-4.55,3.55],yaw:Math.PI}],
  side_lane:[{to:'street',at:[-4.55,3.55],yaw:Math.PI},{to:'tea_stall',at:[4.55,3.55],yaw:Math.PI}],
  tea_stall:[{to:'street',at:[-4.55,3.55],yaw:Math.PI},{to:'side_lane',at:[4.55,3.55],yaw:Math.PI}],
  upper_hall:[{to:'corridor',at:[4.55,3.55],yaw:Math.PI},{to:'washroom',at:[-5.5,-1.5],yaw:Math.PI/2},{to:'terrace',at:[0,-3.46],yaw:0}],
  washroom:[{to:'upper_hall',at:[4.55,3.55],yaw:Math.PI}],
  terrace:[{to:'upper_hall',at:[0,3.55],yaw:Math.PI}],
};
