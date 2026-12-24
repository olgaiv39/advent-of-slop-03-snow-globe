/** Local changes to the existing plate. Coordinates are fractions of its art bounds. */
export function refineRiverfront(c:CanvasRenderingContext2D,source:HTMLImageElement,w:number,h:number){
  // The CTBUH height comparison supports a slightly taller DoubleTree mass.
  // Extend only the tower behind its podium. Leave the podium and bank in place.
  const x=.278*w, y=.225*h, width=.267*w, height=.205*h;
  const raised=.019*h;
  c.clearRect(x,y-raised,width,height+raised);
  c.drawImage(source,x,y,width,height,x,y-raised,width,height+raised);

  c.save();c.scale(w,h);
  c.lineCap='butt';
  // The curved Royal Plaza curtain wall has a fine continuous spine and silver fins.
  c.strokeStyle='#b8d5e25e';c.lineWidth=.0011;
  c.beginPath();c.moveTo(.085,.132);c.quadraticCurveTo(.137,.053,.243,.141);c.stroke();
  c.strokeStyle='#b9ccdb46';
  for(const [u,v] of [[.103,.111],[.118,.101],[.131,.097]] as const){
    c.beginPath();c.moveTo(u,v);c.lineTo(u+.0009,.551);c.stroke();
  }
  c.strokeStyle='#8cabc89a';c.lineWidth=.0012;
  c.beginPath();c.moveTo(.171,.085);c.lineTo(.171,.011);c.stroke();

  // Dark, faceted Galleria podium reads as a separate six-storey base.
  c.fillStyle='#19233047';
  c.beginPath();c.moveTo(.252,.457);c.lineTo(.574,.451);c.lineTo(.574,.471);c.lineTo(.252,.476);c.closePath();c.fill();
  c.strokeStyle='#bdcad18c';c.lineWidth=.0011;
  c.beginPath();c.moveTo(.252,.455);c.lineTo(.574,.449);c.stroke();
  c.strokeStyle='#d2a77473';
  c.beginPath();c.moveTo(.254,.568);c.lineTo(.564,.538);c.stroke();

  // Broad cornice and gently raked white supports of the Sports Palace.
  c.strokeStyle='#d0dce2a4';c.lineWidth=.0018;
  c.beginPath();c.moveTo(.596,.451);c.quadraticCurveTo(.759,.515,.953,.454);c.stroke();
  for(let i=0;i<11;i++){
    const u=.704+i*.0212,v=.494-(u-.80)**2*1.6;
    c.strokeStyle=i%3===0?'#d8dcdb85':'#b2bfc695';
    c.lineWidth=i%3===0?.0020:.0016;
    c.beginPath();c.moveTo(u,v);c.lineTo(u-.004,.572-(u-.70)*.055);c.stroke();
  }
  c.restore();
}

export const riverReflections=[
  [.155,.776,.143,.016,'blue'],[.205,.758,.095,.006,'warm'],
  [.302,.733,.141,.026,'white'],[.369,.720,.137,.032,'warm'],
  [.432,.707,.16,.026,'warm'],[.524,.690,.167,.031,'warm'],
  [.622,.679,.152,.025,'warm'],[.711,.660,.126,.024,'white'],
  [.790,.653,.132,.022,'warm'],[.865,.642,.109,.023,'warm'],
  [.932,.635,.083,.013,'white'],
] as const;
