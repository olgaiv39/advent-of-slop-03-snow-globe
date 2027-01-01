export const views=['victory','river','upper'] as const;
export type View=typeof views[number];
export const lights=['blue','evening','midnight'] as const;
export type Lighting=typeof lights[number];
export type Geometry={x:number;y:number;r:number};
export type Point=readonly [number,number];
export type Road=readonly Point[];
export type Frame={view:View;lighting:Lighting;angle:number;zoom:number;time:number;tilt:number;quality:number;static:boolean;from?:View;mix?:number};

export function framing(width:number,height:number,form:'wide'|'tall'|'quiet'|'postcard'|'clean'):Geometry{
  const independent=form==='clean'||form==='quiet';
  const narrow=form==='tall';
  const short=narrow&&height<552;
  const r=Math.min(width*(narrow?.456:independent?.43:.333),height*(short?.311:narrow?.337:form==='postcard'?.347:.398));
  return {x:width*(narrow||independent?.5:form==='postcard'?.669:.656),y:height*(short?.522:narrow?.545:form==='postcard'?.479:.451),r};
}
