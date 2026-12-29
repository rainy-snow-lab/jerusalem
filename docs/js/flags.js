// Флаги: движение ткани рассчитано заранее (вес, упругость, порывы ветра, складки не проходят друг сквозь друга) и проигрывается по кадрам.
import { THREE, D, U, Q, patch, gy, lerp } from './core.js';
import { json, unz, breathe } from './net.js';
import { Geo, L, STARGLSL } from './geo.js';
import { scatter, addMesh } from './props.js';
import { hash } from './city.js';

let J = null, pos, nor; const LEAN = .80, SN = Math.sin(LEAN), CS = Math.cos(LEAN);
/** Разворачивает сжатое движение в две текстуры: положение каждой точки ткани и её наклон с глубиной складки. */
export async function loadFlag() {
  J = await json('data/flag.z.json'); const B = new Uint8Array(await unz(J.d)); await breathe();
  const { nx, ny } = J, N = nx * ny, F = J.s.reduce((a, k) => a + k.L, 0), P = new Uint16Array(N * F * 4), M = new Uint8Array(N * F * 4), h = THREE.DataUtils.toHalfFloat, p = new Float32Array(N * 3); let o = 0, row = 0;
  for (const k of J.s) {
    const mu = new Int16Array(B.buffer, o, N * 3); o += N * 6; const co = new Int16Array(B.buffer, o, k.L * k.K); o += k.L * k.K * 2; const V = new Int8Array(B.buffer, o, k.K * N * 3); o += k.K * N * 3; k.row = row;
    for (let f = 0; f < k.L; f++, row++) { await breathe();
      for (let i = 0; i < N * 3; i++) p[i] = mu[i] / 32767 * k.mu; for (let c = 0; c < k.K; c++) { const a = co[f * k.K + c] / 32767 / 127 * k.c[c], b = c * N * 3; for (let i = 0; i < N * 3; i++) p[i] += a * V[b + i] }
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const i = y * nx + x, l = (y * nx + Math.max(0, x - 1)) * 3, r = (y * nx + Math.min(nx - 1, x + 1)) * 3, d = (Math.max(0, y - 1) * nx + x) * 3, u = (Math.min(ny - 1, y + 1) * nx + x) * 3, q = i * 3, w = (row * N + i) * 4;
        const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2]; let n0 = ay * bz - az * by, n1 = az * bx - ax * bz, n2 = ax * by - ay * bx; const m = Math.hypot(n0, n1, n2) || 1; n0 /= m; n1 /= m; n2 /= m;
        const c = ((p[l] + p[r] + p[d] + p[u]) / 4 - p[q]) * n0 + ((p[l + 1] + p[r + 1] + p[d + 1] + p[u + 1]) / 4 - p[q + 1]) * n1 + ((p[l + 2] + p[r + 2] + p[d + 2] + p[u + 2]) / 4 - p[q + 2]) * n2, e = x && y && x < nx - 1 && y < ny - 1 ? c / .008 : 0;
        P[w] = h(p[q]); P[w + 1] = h(p[q + 1]); P[w + 2] = h(p[q + 2]); P[w + 3] = 15360; M[w] = n0 * 127 + 128; M[w + 1] = n1 * 127 + 128; M[w + 2] = n2 * 127 + 128; M[w + 3] = Math.max(-1, Math.min(1, e)) * 127 + 128
      }
    }
  }
  pos = new THREE.DataTexture(P, N, F, THREE.RGBAFormat, THREE.HalfFloatType); nor = new THREE.DataTexture(M, N, F); pos.needsUpdate = nor.needsUpdate = true; J.d = null
}
const PLAY = `uniform sampler2D uFP,uFN; uniform vec3 uFl; void clothAt(out vec3 P,out vec4 N){ float f=mod(uTimeV*uFl.z+fract(sin(dot(instanceMatrix[3].xz,vec2(12.71,31.17)))*437.5)*uFl.y,uFl.y); int a=int(f),b=a+1; if(b>=int(uFl.y)) b=0; int r=int(uFl.x); float k=fract(f); P=mix(texelFetch(uFP,ivec2(gl_VertexID,r+a),0).xyz,texelFetch(uFP,ivec2(gl_VertexID,r+b),0).xyz,k); N=mix(texelFetch(uFN,ivec2(gl_VertexID,r+a),0),texelFetch(uFN,ivec2(gl_VertexID,r+b),0),k)*2.-1.; }`;
// Флажки на гирляндах привязаны верхним краем и качаются на шнуре.
const HANG = `void hangAt(vec2 t,out vec3 P,out vec3 N){ float h=fract(sin(dot(instanceMatrix[3].xz,vec2(12.71,31.17)))*437.5)*6.283,l=.5-(t.y-.5)-.5+.5,g=.28+.22*sin(uTimeV*.52+instanceMatrix[3].x*.05); l=1.-t.y; float a=g+.20*sin(uTimeV*2.6+h)+.22*l*sin(uTimeV*5.1+h*2.+t.x*3.),b=.16*sin(uTimeV*3.7+h+t.x*4.2+l*2.)*l; P=vec3(t.x*1.375,.5-cos(a)*l,sin(a)*l+b*.5); N=normalize(vec3(-b*2.2*cos(t.x*4.2+h),sin(a),cos(a))); }`;
const FABRIC = `
  // размеры настоящего полотнища 220 на 160 см: полосы 25 см в 15 см от края, звезда со стороной 69 см
  vec2 fq=vT*vec2(220.,160.); vec2 p=vec2((vT.x-.5)*1.375,vT.y-.5); float w=fwidth(p.y)+fwidth(p.x)*.5+.0006; float s=smoothstep(w,-w,abs(abs(p.y)-.3281)-.0781); s=max(s,smoothstep(w,-w,star(p,.214,.0172)));
  float fw=max(fwidth(fq.x),fwidth(fq.y)),e0=min(fq.y,160.-fq.y),e1=220.-fq.x; float hem=max(smoothstep(2.2+fw,2.2-fw,e0),smoothstep(3.6+fw,3.6-fw,e1)),head=smoothstep(4.+fw,4.-fw,fq.x);
  float thr=.5*vn(vec2(fq.x*.11,fq.y*2.6))+.5*vn(vec2(fq.x*2.6+7.,fq.y*.09)); float wv=1.-smoothstep(.05,.13,fw); vec2 th=fq*3.6; float wa=mod(floor(th.x)+floor(th.y),2.); float knot=mix(.5+.5*cos((fract(th.x)-.5)*6.283),.5+.5*cos((fract(th.y)-.5)*6.283),wa);
  vec3 cl=mix(vec3(.69,.695,.705),vec3(.004,.036,.40),s*(1.-head)); cl*=1.+(thr-.5)*.13+(knot-.6)*.22*wv; cl=mix(cl,vec3(.80,.79,.75),head*.8); cl*=mix(vec3(1.),vec3(.93,.90,.84),.6*smoothstep(.45,.95,vn(fq*.035+instS))+.35*smoothstep(150.,220.,fq.x));
  { float sa=smoothstep(.34,.12,fw),l=min(min(abs(e0-1.9),min(abs(e1-3.2),abs(e1-2.4))),min(abs(fq.x-3.7),abs(fq.x-.8))),al=abs(e0-1.9)<.2?fq.x:fq.y; cl*=1.-.38*sa*smoothstep(.14,.05,l)*step(.3,fract(al*2.2)); float g=min(length(fq-vec2(2.,4.5)),length(fq-vec2(2.,155.5))); cl=mix(cl,vec3(.42,.33,.16),smoothstep(1.35+fw,1.35-fw,g)); cl*=1.-.85*smoothstep(.65+fw,.65-fw,g); }
  float fo=vAO*(gl_FrontFacing?1.:-1.); city.ao*=1.-.42*clamp(fo,0.,1.); cl*=mix(1.,.66,uWet); diffuseColor.rgb=cl; gThin=.62*(1.-.45*max(hem,head)); gSheen=.45*(1.-uWet*.5);`;
const BUMP = `
  { vec2 q=vT*vec2(220.,160.); float f=max(fwidth(q.x),fwidth(q.y)); vec2 dq=vec2(q.x*.8+q.y*.35,q.y*.9-q.x*.25);
    float h=1.1*vn(dq*vec2(.022,.075)+instS)+.16*vn(dq*vec2(.06,.21)+3.1)+.035*vn(dq*vec2(.3,.6)+9.7)*smoothstep(3.,1.,f); vec2 cr=abs(fract(vec2(q.x/55.,q.y/40.)+.5)-.5)*vec2(55.,40.); h+=.07*(1.-smoothstep(0.,4.5,min(cr.x,cr.y)));
    float e0=min(q.y,160.-q.y),e1=220.-q.x; h+=.10*(smoothstep(2.6,2.,e0)+smoothstep(4.,3.4,e1)+smoothstep(4.4,3.8,q.x));
    { vec2 th=q*3.6; float wa=mod(floor(th.x)+floor(th.y),2.); h+=.018*mix(cos((fract(th.x)-.5)*6.283),cos((fract(th.y)-.5)*6.283),wa)*(1.-smoothstep(.05,.13,f)); }
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; float k=.02*instZ; vec3 g=sign(dt)*(dFdx(h)*k*r1+dFdy(h)*k*r2); normal=normalize(abs(dt)*normal-g+1e-9*normal); }`;
const cloth = o => patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .62 }), {
  key: o ? 'flag' : 'flagH', thin: true, uniforms: { uTimeV: U.uTime, uFP: { value: pos }, uFN: { value: nor }, uFl: { value: o || new THREE.Vector3() } },
  vPars: 'uniform float uTimeV; varying vec2 vT; varying float vAO; flat varying float instS,instZ; vec3 cP;' + (o ? PLAY : HANG),
  vNormal: (o ? 'vec4 cN; clothAt(cP,cN); objectNormal=normalize(cN.xyz); vAO=cN.w;' : 'vec3 cN; hangAt(uv,cP,cN); objectNormal=cN; vAO=0.;') + ' instZ=length(instanceMatrix[1].xyz); instS=mod(instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7,97.);', vPos: 'vT=uv; transformed=cP;',
  fPars: 'varying vec2 vT; varying float vAO; flat varying float instS,instZ;' + STARGLSL, fMap: FABRIC, fNormal: o ? BUMP : '', fRough: 'roughnessFactor=mix(roughnessFactor,.36,uWet);', fLight: 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*.05*uSunUp;'
});
const shade = o => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTimeV = U.uTime; s.uniforms.uFP = { value: pos }; s.uniforms.uFN = { value: nor }; s.uniforms.uFl = { value: o }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTimeV;' + PLAY).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 n_; clothAt(transformed,n_); }') }; m.customProgramCacheKey = () => 'flagD'; return m };
/** Сетка полотнища; на телефоне треугольников вчетверо меньше, номера точек те же. */
function sheet(k) { const { nx, ny } = J, g = new THREE.BufferGeometry(), p = [], uv = [], ix = [], st = Q.mobile ? 2 : 1; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const u = x / (nx - 1), v = y / (ny - 1); uv.push(u, v); if (k) { const a = .42 + v, b = u * 1.375; p.push(SN * a + CS * b, CS * a - SN * b, (u - .5) * .9) } else p.push(u * 1.375, v - .5 - u * .5, (v - .5) * .9) } for (let y = 0; y < ny - 1; y += st) for (let x = 0; x < nx - 1; x += st) { const a = y * nx + x, b = a + st, c = a + st * nx, d = c + st; ix.push(a, b, d, a, d, c) } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g }

export function buildFlags() {
  const fl = D.flags, gp = new Geo(30000), POLE = [222, 222, 220], ROPE = [205, 200, 188], GOLD = [196, 158, 84], big = [], wal = [];
  for (const f of fl) if (f.wall) { // короткое древко из стены, полотнище свисает складками
    const r = f.r - .5 + (f.mast ? 0 : hash(f.x, f.z) - .5) * .7, k = f.s, X = Math.cos(r), Z = -Math.sin(r), at = a => [f.x + X * SN * a * k, f.y + CS * a * k, f.z + Z * SN * a * k]; wal.push({ x: f.x, y: f.y, z: f.z, r, s: k });
    gp.cyl(at(-.08), at(1.46), .014, [150, 112, 74], L.WOOD, 6); gp.cyl(at(-.04), at(.16), f.mast ? .034 : .026, [70, 72, 76], L.PAINT, 6); const t = at(1.46); gp.lathe(t[0], t[1] - .025, t[2], [[.004, 0], [.026, .02], [.026, .035], [.004, .055]], 6, GOLD, L.PAINT)
  } else {
    const r = f.pole ? .32 + (hash(f.x, f.z) - .5) * .3 : f.r, X = Math.cos(r), Z = -Math.sin(r), top = f.top ?? f.y + f.s * .55, g0 = f.pole ? gy(f.x, f.z) : f.y - f.s * 1.6; big.push({ x: f.x + X * .055, y: f.y, z: f.z + Z * .055, r, s: f.s });
    if (f.pole) gp.lathe(f.x, g0, f.z, [[.5, 0], [.5, .3], [.12, .3], [.12, .42], [.07, .44], [.042, f.pole]], 12, POLE, L.PAINT); gp.lathe(f.x, top, f.z, [[.05, 0], [.05, .04], [.02, .05], [.075, .10], [.088, .145], [.07, .19], [.004, .22]], 10, GOLD, L.PAINT);
    const q = [f.x + X * .06, f.z + Z * .06], q2 = [f.x - Z * .07, f.z + X * .07]; gp.cyl([q[0], f.y + f.s * .5, q[1]], [f.x + X * .04, top, f.z + Z * .04], .007, ROPE, L.PAINT, 4); gp.cyl([q[0], f.y - f.s * .5, q[1]], [q2[0], g0 + 1.3, q2[1]], .007, ROPE, L.PAINT, 4); gp.cyl([q2[0], top, q2[1]], [q2[0], g0 + 1.3, q2[1]], .007, ROPE, L.PAINT, 4)
  }
  J.s.forEach((k, i) => { const o = new THREE.Vector3(k.row, k.L, J.fps); scatter(sheet(i), cloth(o), i ? wal : big, { dist: i ? 260 : 420, cell: 200, depth: shade(o) }) });
  const small = []; for (const [a, b] of D.bunting) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.floor(l / .55)), r = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * l * .05, lerp(a[2], b[2], t)]; let pr = a; for (let i = 1; i <= n; i++) { const p = at(i / n), m = at((i - .5) / n + .5 / n - .2 / l); gp.cyl(pr, p, .008, [230, 230, 230], L.PAINT, 3); if (i < n) small.push({ x: m[0], y: Math.min(m[1], p[1]) - .155, z: m[2], s: .3, r }); pr = p } }
  const g = new THREE.PlaneGeometry(1.375, 1, 6, 5); g.translate(.6875, 0, 0); scatter(g, cloth(null), small, { dist: 90, cell: 120, shadow: false }); addMesh(gp, false)
}
