// Three paired prompts per axis, each -2..2. No crosswalk from archetype scores.
export function spectrum(values:unknown){
 if(!Array.isArray(values)||values.length!==12||!Array.from(values).every(v=>Number.isInteger(v)&&v>=-2&&v<=2))return null;
 return ['EI','SN','TF','JP'].map((pair,i)=>{
  const total=values[i*3]+values[i*3+1]+values[i*3+2];
  return {total,letter:total===0?'X':pair[total>0?1:0],position:50+total*50/6};
 });
}
