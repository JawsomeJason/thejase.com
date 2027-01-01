import { drawnLight, propertiesOf } from "./wear.ts";

/* The whole model is too heavy to stand before the first paint. So the build works it out at a few heights of the sun, in the morning and in the evening, and the head mixes its neighbors. wear() puts the full light on after the paint. */
const HEIGHTS = [5, 9.5, 15.5, 18, 23, 26, 29, 30.5, 90], SIDES = [-50, -25, 0, 25, 50];
const NAMES = ["--thejase-light-color", "--thejase-color-text", "--thejase-color-text-muted"] as const;
const partsOf = (css: string) => css.match(/\d+/g)!.map(Number);
const table = HEIGHTS.map((height) => SIDES.map((side) => { const all = propertiesOf(drawnLight({ is: "day", sun: { height, side } })); return [...partsOf(all[NAMES[0]]!), partsOf(all[NAMES[1]]!)[0]!, partsOf(all[NAMES[2]]!)[0]!]; }));

/** The text of a function (height, side) for the head. It writes the color of the paper and the two inks on <html>. A night is a height under 0. */
export const headLight = `(h,s)=>{let H=${JSON.stringify(HEIGHTS)},S=${JSON.stringify(SIDES)},T=${JSON.stringify(table)},M=Math,f=(A,v)=>{let i=0;v=M.min(A[A.length-1],M.max(A[0],v));while(v>A[i+1])i++;return[i,(v-A[i])/(A[i+1]-A[i])]},m=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),[i,t]=f(H,h),[j,u]=f(S,s),r=k=>m(T[i][k],T[i+1][k],t),c=m(r(j),r(j+1),u).map(M.round),p=(k,v)=>document.documentElement.style.setProperty("--thejase-"+k,\`rgb(\${v.join(" ")})\`);p("light-color",c.slice(0,3));p("color-text",[c[3],c[3],c[3]]);p("color-text-muted",[c[4],c[4],c[4]])}`;
