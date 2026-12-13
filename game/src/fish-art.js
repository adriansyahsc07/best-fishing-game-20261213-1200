// Procedural fish art: every species gets its body shape, colours and markings.
function bodyPath(ctx, shape, L, H) {
  ctx.beginPath();
  if (shape === 'round') { ctx.ellipse(0, 0, L * .42, H * .78, 0, 0, Math.PI * 2); }
  else if (shape === 'ray') { ctx.ellipse(0, 0, L * .5, H * .55, 0, 0, Math.PI * 2); }
  else if (shape === 'eel') {
    ctx.moveTo(-L * .5, 0);
    ctx.bezierCurveTo(-L * .2, -H * .7, L * .15, H * .6, L * .5, -H * .1);
    ctx.bezierCurveTo(L * .15, H * .95, -L * .2, -H * .25, -L * .5, H * .35);
    ctx.closePath();
  } else {
    const nose = shape === 'marlin' ? L * .62 : L * .5;
    const deep = shape === 'bass' || shape === 'tuna' ? 1 : shape === 'pike' || shape === 'slim' ? .55 : .8;
    ctx.moveTo(nose, 0);
    ctx.bezierCurveTo(L * .25, -H * deep, -L * .2, -H * deep * .85, -L * .42, -H * .18);
    ctx.lineTo(-L * .42, H * .18);
    ctx.bezierCurveTo(-L * .2, H * deep * .85, L * .25, H * deep, nose, 0);
    ctx.closePath();
  }
}
export function drawFish(ctx, sp, x, y, length, flip = 1, tilt = 0, alpha = 1) {
  const L = length, H = length * (sp.shape === 'round' ? .42 : sp.shape === 'ray' ? .3 : .24);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  // tail
  ctx.fillStyle = sp.fin; ctx.beginPath();
  if (sp.shape === 'ray') { ctx.moveTo(-L * .45, 0); ctx.quadraticCurveTo(-L * .95, H * .5, -L * 1.05, H * 1.1); ctx.lineWidth = Math.max(2, L * .03); ctx.strokeStyle = sp.fin; ctx.stroke(); }
  else if (sp.shape !== 'eel') {
    const fork = sp.shape === 'tuna' ? 1.2 : sp.shape === 'marlin' ? 1.0 : .9;
    ctx.moveTo(-L * .4, 0); ctx.lineTo(-L * .66, -H * fork); ctx.lineTo(-L * .56, 0);
    ctx.lineTo(-L * .66, H * fork); ctx.closePath(); ctx.fill();
  }
  // dorsal fin (sail for marlin/grayling)
  ctx.beginPath();
  if (sp.shape === 'marlin') { ctx.fillStyle = sp.body; ctx.moveTo(-L * .16, -H * .65); ctx.quadraticCurveTo(L * .02, -H * 1.55, L * .3, -H * .72); ctx.closePath(); }
  else if (sp.shape === 'shark') { ctx.moveTo(-L * .05, -H * .75); ctx.lineTo(L * .08, -H * 1.7); ctx.lineTo(L * .28, -H * .7); ctx.closePath(); }
  else { ctx.moveTo(-L * .18, -H * .72); ctx.quadraticCurveTo(L * .05, -H * 1.35, L * .24, -H * .68); ctx.closePath(); }
  ctx.fill();
  // body
  bodyPath(ctx, sp.shape, L, H);
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, sp.body); grad.addColorStop(.62, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad; ctx.fill();
  ctx.save(); bodyPath(ctx, sp.shape, L, H); ctx.clip();
  // markings per family
  ctx.fillStyle = sp.stripe; ctx.strokeStyle = sp.stripe;
  if (sp.shape === 'perch' || sp.id === 'mackerel') {
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-L * .3 + i * L * .15, 0); ctx.rotate(.25); ctx.globalAlpha *= .75; ctx.fillRect(-L * .035, -H, L * .07, H * 2); ctx.restore(); }
  } else if (sp.shape === 'trout' || sp.id === 'coral' || sp.id === 'muskie') {
    ctx.globalAlpha *= .55;
    for (let i = 0; i < 18; i++) {
      const px = -L * .38 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * L * .72;
      const py = -H * .62 + ((Math.sin(i * 78.233) * 12543.123) % 1 + 1) % 1 * H * 1.15;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.2, L * .015), 0, 7); ctx.fill();
    }
  } else if (sp.shape === 'carp' && (sp.id === 'koi' || sp.id === 'ghost')) {
    ctx.globalAlpha *= .85;
    [[-.25,-.2,.16],[.05,.25,.2],[.28,-.3,.13]].forEach(([a,b,r]) => { ctx.beginPath(); ctx.ellipse(a * L, b * H, r * L, r * H * 1.4, .4, 0, 7); ctx.fill(); });
  } else if (sp.shape === 'ray' || sp.id === 'grouper' || sp.id === 'lantern') {
    ctx.globalAlpha *= .9;
    for (let i = 0; i < 12; i++) { const px = -L * .4 + (i * 29 % 80) / 100 * L, py = -H * .5 + (i * 41 % 100) / 100 * H; ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, L * .025), 0, 7); ctx.fill(); }
  } else {
    ctx.globalAlpha *= .5; ctx.fillRect(-L * .45, -H * .07, L * .95, H * .14);
  }
  // scale sheen
  ctx.globalAlpha = .18; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(L * .05, -H * .45, L * .38, H * .32, -.15, 0, 7); ctx.fill();
  ctx.restore();
  // pectoral fin + gill
  ctx.fillStyle = sp.fin; ctx.beginPath();
  ctx.moveTo(L * .08, H * .25); ctx.quadraticCurveTo(-L * .05, H * 1.05, L * .22, H * .8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(1.5, L * .014);
  ctx.beginPath(); ctx.arc(L * .3, 0, H * .72, -1.1, 1.1); ctx.stroke();
  // catfish whiskers / marlin bill
  if (sp.shape === 'catfish') { ctx.strokeStyle = sp.body; ctx.lineWidth = Math.max(1.5, L * .016);
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(L * .46, s * H * .18); ctx.quadraticCurveTo(L * .72, s * H * .55, L * .86, s * H * .35); ctx.stroke(); }); }
  if (sp.shape === 'marlin') { ctx.strokeStyle = sp.body; ctx.lineWidth = Math.max(2, L * .03);
    ctx.beginPath(); ctx.moveTo(L * .58, 0); ctx.lineTo(L * .95, -H * .08); ctx.stroke(); }
  // eye + mouth
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * .38, -H * .28, Math.max(2, L * .03), 0, 7); ctx.fill();
  ctx.fillStyle = '#14202a'; ctx.beginPath(); ctx.arc(L * .395, -H * .28, Math.max(1.2, L * .018), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = Math.max(1.5, L * .013);
  ctx.beginPath(); ctx.arc(L * .47, H * .12, L * .05, .4, 2.2); ctx.stroke();
  ctx.restore();
}
