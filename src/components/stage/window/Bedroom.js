// Adapted from the supplied 走到窗边 scene. Coordinates are in the original 1344 × 756 painting.
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { rangeProgress, smoothstep, lerp } from "../../../utils/physics";
import { mistralOscillation } from "../../../utils/physics";
import { useViewport } from "../../../utils/useViewport";
import { RESUME_SCRIPT } from "../../../data/resumeScript";
import { WALK_START, AT_WINDOW, GALLERY_STOP, paintings, loadPainting, slant, portraitLayout, artView } from "./paintings.js";
import { loadImage } from "./paintings.js";
const windowPlates = ["/assets/scenes/act1-bedroom-base.jpg", "/assets/paintings/learnloop-harvest.webp"];
const petals = [{
  start: .051,
  end: .1,
  y: 165,
  reach: 464,
  lift: 49,
  drop: 148,
  size: 22,
  texture: [64, 1083, 64, 30]
}, {
  start: .068,
  end: .115,
  y: 207,
  reach: 315,
  lift: -38,
  drop: 177,
  size: 19,
  texture: [28, 1035, 36, 17]
}, {
  start: .08,
  end: .128,
  y: 165,
  reach: 443,
  lift: 25,
  drop: 153,
  size: 21,
  texture: [74, 1086, 54, 25]
}];
function shutterAngle(s, e, n) {
  const a = s + Math.max(0, .03 - s) * e;
  const r = n ? .033 : .023;
  const l = rangeProgress(a, r + .046, r + .088);
  return smoothstep(rangeProgress(a, r, r + .046)) - .027 * (1 - Math.exp(-4.3 * l) * Math.cos(9 * l));
}
function paintShutter(s, e, n, a) {
  const r = shutterAngle(n, 0, a) * (a ? 113 : 104) * Math.PI / 180;
  const l = a ? 814 : 676;
  const u = a ? -1 : 1;
  const f = a ? 62 : 76;
  const p = Math.sin(r);
  const d = x => {
    const S = 455 / (455 - f * x * p);
    return {
      x: l + u * f * x * Math.cos(r) * S,
      y: 198 - (101 - x) * S,
      height: (210 + 5 * x) * S
    };
  };
  const g = d(1);
  const _ = u * 5.6 * p;
  s.save();
  s.shadowColor = "rgba(9,22,29," + .4 * p + ")";
  s.shadowBlur = 9;
  s.shadowOffsetY = 9 * p;
  s.shadowOffsetX = -u * 9 * p;
  s.beginPath();
  s.moveTo(l, 97);
  s.lineTo(g.x, g.y);
  s.lineTo(g.x + 4, g.y + g.height);
  s.lineTo(l + 4, 307);
  s.closePath();
  s.fillStyle = "#152d25";
  s.fill();
  s.restore();
  s.save();
  s.transform(1, 0, .018, 1, -1.75, 0);
  const v = r > Math.PI / 2;
  for (let x = 0; x < f; x++) {
    const S = d(x / f);
    const E = d((x + 1) / f);
    const y = l + u * x - (a ? 1 : 0);
    const b = Math.abs(E.x - S.x);
    b < .02 || s.drawImage(e, y, 97, 1.4, 210 + 5 * x / f, Math.min(S.x, E.x), S.y, b + .65, S.height);
  }
  if (Math.abs(_) > .01) {
    const x = g.x + (v ? -_ : 0);
    s.drawImage(e, 741, 98, 10, 210, Math.min(x, x + _), g.y, Math.abs(_) + .6, g.height);
    s.globalCompositeOperation = "screen";
    s.globalAlpha = .5 * p;
    s.drawImage(e, 730, 99, 4, 208, x, g.y, 1.6, g.height);
  }
  s.restore();
}
function paintWindow(s, e, n, a) {
  const [r, l] = e;
  s.clearRect(580, 40, 752, 600);
  const u = n + Math.max(0, .03 - n) * a;
  if (u <= .023) return;
  s.save();
  s.clip(new Path2D("M675 97L813 98 817 307 754 313 679 308Z"));
  s.drawImage(l, 467, 54, 397, 620, 680, 99, 135, 211);
  const f = s.createLinearGradient(677, 0, 816, 0);
  f.addColorStop(0, "#122b28");
  f.addColorStop(.095, "#19302944");
  f.addColorStop(.36, "#ffe99714");
  f.addColorStop(.88, "#f3dc8409");
  f.addColorStop(1, "#122d28");
  s.fillStyle = f;
  s.fillRect(675, 96, 143, 218);
  s.drawImage(r, 678, 98, 137, 5, 678, 97, 136, 6);
  s.drawImage(r, 694, 299, 48, 6, 680, 304, 136, 9);
  s.restore();
  paintShutter(s, r, u, false);
  paintShutter(s, r, u, true);
  const p = smoothstep(rangeProgress(n, .052, .084)) * (1 - smoothstep(rangeProgress(n, .118, .1412)));
  if (p) {
    s.save();
    s.clip(new Path2D("M892 396 Q914 352 973 361 L975 380 Q928 386 892 419Z"));
    for (let d = 892; d < 976; d++) {
      const g = (d - 892) / 84;
      const _ = p * Math.sin(Math.PI * g) * (-2.5 + 2.5 * Math.sin(n * 180 - g * 5));
      s.drawImage(r, d, 350, 1.5, 75, d, 350 + _, 1.5, 75);
    }
    s.restore();
  }
}
function paintPetals(s, e, n) {
  s.clearRect(580, 40, 752, 600);
  petals.forEach(({
    start: a,
    end: r,
    y: l,
    reach: u,
    lift: f,
    drop: p,
    size: d,
    texture: g
  }, _) => {
    const v = rangeProgress(n, a, r);
    if (v <= 0 || v >= 1) return;
    const x = v * 6.2 + _ * .7;
    const S = v * (1.48 - .48 * v);
    const E = Math.sin(v * 5.9);
    const y = Math.cos(x * 1.45);
    const b = d * (.72 + .49 * v);
    const w = 5 * Math.sin(x);
    s.save();
    s.translate(740 + u * S + 13 * E, l + p * v * v - f * E + 11 * Math.sin(x * 2));
    s.rotate(.23 + .86 * Math.sin(x - .8) + .55 * v + _ * .38);
    s.scale(b / 60, b / 60 * (.77 + .31 * Math.abs(y)));
    s.translate(-30, -12);
    const D = new Path2D();
    D.moveTo(0, 10);
    D.bezierCurveTo(15, 10 + w, 23, 0, 38, 2);
    D.quadraticCurveTo(53, 4, 60, 0);
    D.bezierCurveTo(47, 16, 43, 23, 26, 21);
    D.quadraticCurveTo(12, 20 + w, 0, 10);
    s.clip(D);
    s.globalAlpha = .9 * smoothstep(v * 5) * smoothstep((1 - v) * 4);
    const [A, C, P, M] = g;
    s.drawImage(e, A, C, P, M, 0, 0, 60, 24);
    s.globalAlpha *= .23 + .14 * y;
    s.fillStyle = "#ffe799";
    s.fillRect(0, 0, 60, 24);
    s.restore();
  });
}
function StaticWindow({
  progress: s,
  cover: e,
  approach: n
}) {
  const a = React.useRef(null);
  const [r, l] = React.useState([]);
  const u = Math.min(2, Math.max(1, window.devicePixelRatio * e / 1344));
  React.useEffect(() => {
    let p = true;
    const d = windowPlates.map(g => {
      const _ = new Image();
      _.src = g;
      return _;
    });
    Promise.all(d.map(g => g.decode())).then(() => {
      p && l(d);
    }).catch(() => {});
    return () => {
      p = false;
    };
  }, []);
  React.useLayoutEffect(() => {
    var d;
    const p = (d = a.current) == null ? void 0 : d.getContext("2d");
    !p || !r.length || (p.setTransform(u, 0, 0, u, -580 * u, -40 * u), paintWindow(p, r, s, n));
  }, [s, u, r, n]);
  const f = smoothstep(rangeProgress(s, .036, .079));
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [jsxRuntime.jsx("canvas", {
      "aria-hidden": true,
      ref: a,
      width: Math.ceil(752 * u),
      height: Math.ceil(600 * u),
      className: "absolute z-[1]",
      style: {
        left: "43.15476%",
        top: "5.291%",
        width: "55.95238%",
        height: "79.365%",
        opacity: smoothstep(rangeProgress(s + Math.max(0, .03 - s) * n, .018, .026))
      }
    }), jsxRuntime.jsx("div", {
      className: "absolute inset-0 mix-blend-soft-light",
      style: {
        background: "radial-gradient(ellipse 24% 46% at 57% 45%,#ffe792,transparent), radial-gradient(ellipse 19% 23% at 64% 85%,#ffd970,transparent)",
        opacity: lerp(0, .84, f)
      }
    })]
  });
}
function DriftingPetals({
  progress: s,
  cover: e
}) {
  const n = React.useRef(null);
  const [a, r] = React.useState(null);
  const l = Math.min(2, Math.max(1, window.devicePixelRatio * e / 1344));
  const u = s > petals[0].start - .004 && s < petals[2].end + .004;
  React.useEffect(() => {
    let f = true;
    const p = new Image();
    p.src = "/assets/scenes/act3-sunflower-study.png";
    p.decode().then(() => {
      f && r(p);
    }).catch(() => {});
    return () => {
      f = false;
    };
  }, []);
  React.useLayoutEffect(() => {
    var p;
    const f = (p = n.current) == null ? void 0 : p.getContext("2d");
    !f || !a || !u || (f.setTransform(l, 0, 0, l, -580 * l, -40 * l), paintPetals(f, a, s));
  }, [s, l, a, u]);
  return jsxRuntime.jsx("canvas", {
    "aria-hidden": true,
    ref: n,
    width: Math.ceil(752 * l),
    height: Math.ceil(600 * l),
    className: "absolute",
    style: {
      left: "43.15476%",
      top: "5.291%",
      width: "55.95238%",
      height: "79.365%",
      visibility: u ? "visible" : "hidden"
    }
  });
}
const roomSource = "/assets/window/room.jpg";
const detailSource = "/assets/window/fine.jpg";
const roomScale = 44596 / 1920 / (29696 / 3840);
const landscapeAspect = 585 / 398;
function sampleLandscape(s) {
  const e = document.createElement("canvas");
  e.width = 396;
  e.height = Math.round(396 / landscapeAspect);
  const n = e.getContext("2d");
  const [a, r] = [2522, 482];
  const [l, u] = [585, -2];
  const [f, p] = [12, 398];
  const d = l * p - u * f;
  n.imageSmoothingQuality = "high";
  n.setTransform(p / d * e.width, -u / d * e.height, -f / d * e.width, l / d * e.height, 0, 0);
  n.translate(-a, -r);
  n.scale(roomScale, roomScale);
  n.drawImage(s, 0, 0);
  return e;
}
let landscapeImage;
const getLandscape = () => landscapeImage ?? (landscapeImage = loadImage(roomSource).then(sampleLandscape));
let detailImage;
const getDetail = () => detailImage ?? (detailImage = loadImage(detailSource));
function paintLandscape(s, e) {
  const n = s.getContext("2d");
  let a = false;
  let r = false;
  const l = (f, p, d, g, _) => {
    a || (n.imageSmoothingQuality = "high", n.drawImage(f, p, d, g, _, 0, 0, s.width, s.height), e == null || e());
  };
  const u = new Image();
  u.onload = () => {
    r || l(u, 9, 7, 95, 67);
  };
  u.src = "/assets/props/wall-landscape.png";
  getLandscape().then(f => {
    r = true;
    l(f, 0, 0, f.width, f.height);
  }).catch(() => {});
  return () => {
    a = true;
  };
}
const leftPortrait = {
  art: "/assets/window/boch.jpg",
  frame: "/assets/props/wall-portrait-hero.png",
  width: 94,
  corners: [[14, 38.5], [59.5, 18.5], [76.5, 98.5], [30.5, 115.5]]
};
const rightPortrait = {
  art: "/assets/window/woman.jpg",
  frame: "/assets/props/wall-portrait-right.png",
  width: 106,
  corners: [[20.6, 42.6], [69.2, 20.6], [90.4, 112.2], [39, 127.4]]
};
const loadPortrait = ({
  art
}) => loadImage(art);
function paintPortrait(s, e, n) {
  const a = s.getContext("2d");
  const r = s.width / e.width;
  const l = e.corners.map(([p, d]) => [p * r, d * r]);
  let u = false;
  const f = (p, d) => {
    if (u) return;
    if (a.clearRect(0, 0, s.width, s.height), a.imageSmoothingQuality = "high", a.drawImage(p, 0, 0, s.width, s.height), !d) {
      n == null || n();
      return;
    }
    const g = d.width;
    const _ = d.height;
    const v = (x, S, E, y) => {
      const [b, w, D] = [l[x], l[S], l[E]];
      const [A, C, P] = y;
      const M = [(b[0] + w[0] + D[0]) / 3, (b[1] + w[1] + D[1]) / 3];
      a.save();
      a.beginPath();
      for (const [q, J] of [b, w, D]) a.lineTo(q + (q - M[0]) * .005, J + (J - M[1]) * .005);
      a.clip();
      const R = (C[0] - A[0]) * (P[1] - A[1]) - (P[0] - A[0]) * (C[1] - A[1]);
      const U = q => [((w[q] - b[q]) * (P[1] - A[1]) - (D[q] - b[q]) * (C[1] - A[1])) / R, ((D[q] - b[q]) * (C[0] - A[0]) - (w[q] - b[q]) * (P[0] - A[0])) / R];
      const [N, H] = U(0);
      const [G, $] = U(1);
      a.transform(N, G, H, $, b[0] - N * A[0] - H * A[1], b[1] - G * A[0] - $ * A[1]);
      a.drawImage(d, 0, 0);
      a.restore();
    };
    v(0, 1, 3, [[0, 0], [g, 0], [0, _]]);
    v(2, 3, 1, [[g, _], [0, _], [g, 0]]);
    a.beginPath();
    l.forEach(([x, S]) => a.lineTo(x, S));
    a.closePath();
    a.lineWidth = .7 * r;
    a.strokeStyle = "#2a1206b0";
    a.stroke();
    n == null || n();
  };
  loadImage(e.frame).then(p => (f(p), loadPortrait(e, e === leftPortrait ? 960 : void 0).then(d => {
    const g = document.createElement("canvas");
    g.width = Math.round(s.width * .62);
    g.height = Math.round(g.width * d.naturalHeight / d.naturalWidth);
    const _ = g.getContext("2d");
    _.imageSmoothingQuality = "high";
    _.drawImage(d, 0, 0, g.width, g.height);
    f(p, g);
  }))).catch(() => {});
  return () => {
    u = true;
  };
}
const vanishingPoint = [757, 291, 785];
const windowCenter = [-.07, -.553, 4.94];
const destination = [.026, -.18, 4.71];
const fieldIndex = 1;
function cameraAt(progress, width, height, left, top, scale) {
  const time = rangeProgress(progress, WALK_START, AT_WINDOW);
  const eased = lerp(time, smoothstep(time), .72);
  const approach = (1 - Math.exp(-2.9 * eased)) / (1 - Math.exp(-2.9));
  const walk = lerp(eased, approach, .52);
  const turn = smoothstep((walk - .7) / .3);
  const eye = [lerp(.075 * smoothstep(walk * 1.4), destination[0], turn), destination[1] * smoothstep((walk - .45) / .55), destination[2] * walk];
  const yaw = -.3937 * smoothstep((walk - .52) / .44);
  const focal = vanishingPoint[2] * scale;
  const tall = portraitLayout(width, height);
  const centered = smoothstep(tall ? walk / .42 : (walk - .22) / .62);
  const cx = lerp(left + vanishingPoint[0] * scale, width / 2, centered);
  const cy = top + vanishingPoint[1] * scale;
  const dx = windowCenter[0] - eye[0];
  const dz = windowCenter[2] - eye[2];
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const depth = Math.max(.05, dz * cos + dx * sin);
  const distance = Math.hypot(dx, dz);
  const crop = artView(paintings[fieldIndex], 0, 0, 1, height / width, tall ? 0 : slant, 1);
  const fullWidth = crop.size * width;
  const initial = 139 * scale / .31;
  const near = .75;
  const offset = (initial / fullWidth * 4.94 - near) / (1 - initial / fullWidth);
  const size = fullWidth * Math.min(1, (offset + near) / (offset + distance));
  const blend = smoothstep((walk - .3) / .56);
  return {
    u: walk,
    eye: eye,
    yaw: yaw,
    focal: focal,
    cx: cx,
    cy: cy,
    anchor: [lerp((dx * cos - dz * sin) / depth * focal, width / 2 - cx, blend), lerp((windowCenter[1] - eye[1]) / depth * focal, height / 2 - cy, blend)],
    size: size,
    field: [lerp(.52, crop.x, blend), lerp(.36 * paintings[fieldIndex].ratio, crop.y, blend)]
  };
}
const furniture = {
  chairL: [[457, 404], [466, 395.6], [473, 397], [480, 386], [490, 380], [504, 376.4], [506, 374], [515, 372.4], [520, 376], [522.6, 383], [523, 410], [523.8, 450], [524.4, 481], [540, 481.6], [570, 484], [588, 486], [600, 487.6], [610, 491], [612, 495], [610.5, 499], [611.4, 510], [612, 550], [611.6, 590], [611.4, 620], [609, 629], [603, 632.6], [596, 629.6], [594.6, 610], [594.6, 601], [584.4, 610.6], [583.6, 630], [584.2, 658], [581.4, 668], [574, 670], [567.6, 667.4], [566, 650], [564, 613], [518.6, 603], [517.4, 614.4], [509, 618.2], [501.6, 612.4], [502, 601], [488, 596], [487.4, 601], [485.6, 630], [484, 643.4], [476, 647.8], [467.6, 645.4], [466, 638], [468.6, 610], [471.6, 570], [471.2, 530], [469.6, 500], [467.6, 470], [463.6, 440], [458.6, 414]],
  table: [[599.4, 347.6], [612, 344], [610, 336], [613.4, 328], [619.4, 323], [619.4, 310], [616.6, 305.4], [622, 303], [633, 303.4], [634.6, 307], [633.2, 312], [634.6, 320], [640.4, 329.4], [643.6, 338.6], [653.4, 335.6], [647.4, 330], [641.8, 322], [643.4, 313.8], [650, 309.8], [656.4, 312.6], [660.2, 319], [663, 313.4], [670, 309.8], [676.2, 311.8], [682, 309.8], [687, 312.8], [686.8, 318], [682.6, 321], [682, 329.4], [694, 330.4], [699, 332], [698.2, 321], [699.6, 320], [704.6, 327.6], [710.6, 329.4], [711.4, 320.4], [712.6, 320.2], [717.4, 327.6], [722.4, 329.4], [722.8, 322.4], [724.6, 322.4], [729.4, 327.8], [733, 331], [733.6, 341.8], [738.4, 343], [750.2, 349.6], [751.6, 358.6], [773.8, 369.6], [774, 377.4], [751.8, 380], [751, 400], [751.8, 430], [752, 470], [752.2, 492], [748.6, 500.4], [742, 501], [735.4, 492.4], [732.4, 478], [731.8, 442], [729.6, 413.4], [720.8, 414.6], [721, 440], [721.8, 456], [720.2, 478.4], [715, 478.8], [707.4, 472.4], [705.4, 456], [703.8, 430], [703.8, 416.8], [661, 421], [660.8, 430], [659.8, 470], [658.4, 506], [655.4, 514], [647, 514.6], [643, 506.4], [641.8, 470], [640.4, 421], [628, 409], [627.6, 410], [627.2, 470], [626.6, 480.4], [620, 484.2], [615.4, 479.4], [614.4, 450], [613, 390], [612.4, 368.4], [599, 356.4]],
  chairR: [[775.6, 333], [777.6, 329], [785, 328.4], [790, 323.4], [796, 320], [806, 319.4], [817, 319], [820.8, 322.6], [822.6, 340], [823.6, 360], [825, 379.6], [840, 383], [856, 387.4], [866.4, 390.6], [868.2, 396], [867.6, 402], [868.6, 430], [868.2, 462], [865.4, 467], [859, 466.2], [856.6, 458.6], [856, 447.6], [843.4, 463.6], [843.8, 488], [840.4, 491.6], [831, 490.6], [829.6, 467], [820.4, 463], [820.2, 470.4], [813, 470.8], [811.8, 460.2], [795.6, 452.6], [795.4, 457], [793.4, 472.6], [784, 473.6], [782, 466.4], [782.6, 430], [782, 390], [779.6, 360]],
  bed: [[872, 300], [874, 296.6], [880, 295], [889, 294.6], [892.8, 299], [894.4, 305.6], [916, 305], [934, 299.4], [956, 292], [970, 289.6], [984, 290], [1e3, 295], [1018, 298.4], [1037.6, 300], [1038.6, 294], [1046, 290], [1059.4, 290.6], [1064, 296], [1067.4, 316], [1070.6, 331], [1110, 360], [1110, 600], [975.4, 598.6], [946, 560.6], [920, 504.6], [895, 465], [886.4, 465], [882.6, 458.4], [877.2, 450], [876.6, 420], [876.6, 380], [873.6, 340]],
  foot: [[977.4, 340], [978.4, 335], [984, 330.4], [994, 330], [1002.6, 333.2], [1005, 340], [1006.6, 348.6], [1034, 348.6], [1058, 339.4], [1080, 328.4], [1110, 321], [1130, 318], [1146, 317.4], [1165, 320], [1184, 325], [1204, 334], [1222, 341.4], [1240, 344], [1244.4, 340], [1245, 328], [1249, 320.6], [1258, 317], [1268, 318], [1274.6, 324], [1276.4, 345], [1279, 450], [1281, 560], [1284.6, 628], [1282, 634], [1264, 637.4], [1251, 634], [1243.6, 622], [1242, 592.4], [1180, 599.6], [1110, 608.6], [1070, 609.6], [1020.6, 611.6], [1015, 618], [1016, 668], [991, 671.4], [973.4, 638], [975, 598], [978.4, 591], [979, 520], [979.4, 460], [978.4, 400], [976.4, 360]]
};
const registration = {
  region: [470, 113, 580, 560],
  scale: 6.615,
  origin: [1901, 1177],
  cols: 30,
  rows: 29,
  steps: 11,
  grid: "nl+dVJpkl6KSvYiae3d3cXiZdbBqjmeDY4RugHB9bm9iaV9wW51Nt1GqU6Fal1iUSJI5lDGaLKA7mUCbn2qfWJpclnaTs4uigJ58pnusd7FqjWeBZYRwgXF+b3Boa2NtX59Ps1GmUKJPnUyZQJYvlyieKqA8lkOXn4agkZ2RmH+Uo4+ng6N+qXynd6FrgWiDaYRzg3J/cXptdmt3Z5NWllSdTaFHoz+fNJsnmCSbKJk5iEGDnZieo52amYyXpJGjhn+Bjn2Sd4dtZGx9a4N4gXl/dnt1enN5bYtckFWTTZZEmDuXL5cmkCSiJ6A5gUF3m5+dqp2tmqaYqJKiio2EjH+KeoR0enF/b4J9f39+e3t6enZ3cn5ihVeKTYxDjjmOL48oiiegKZ40aDpYl5qel52RmqGYnJSZjY+Hi4KHfYN4fnN9cnyCeYN7f3d7dnlzc3hkf1eCTIRChDiDL4ApgiqaK54zazlVjJmbjZyEmoiZiZaKj4uKiYWGgIN9f3t/fHyHe4V6gHd8dXpwdnhje1V9Sn1AfTd7L3cpcShxKHwuaDZacaKUkZt3nHyZhJeIkImLh4eFg4OBgYCBgX2LfIh6gXd8dntwdnNeeFF5Rng+dzR1MHIrayhpKGssZzRce6KSmJeRm42ZkpaSkIqLhoiEhoKEgoOKgIePgop5gnqAen94eXNgdk12QnM9cTVuL2wqaCljKVwoVCxNT6+QmZiWnI+ZlJaWj4mKhIiBh3+Ff4SHgoWOgIx4hXeBeoF6eHVhdkx1PXE5bTRpLGolZiZhKFkkUSRLT62QmZuUnYiZjZeNj4WKg4iAhn6Ef4GGgISCf4V4hXeDen57anxfd0x2OnE0azFnKmcjYyJeIlgiUSJOgJaXi52FnXiahJeHkIeMhoiChYCCgH6CfYCAfIN4g3eBe3Z+Znxbekp4NXUqcCdsJGoiZCJfIVkhVyFWl3edW55tnnmdhJiGkoiNh4qEhoCCfn59fX1+fH58gH59f3OBZHxaeUl5NHgndSNxIm4iaCFhIVohWCFXqXWncaN6oICeh5qLlY6QjIyFiIGFfoN/hH6DfoCAf4F6gXGAZYBZfkd+NHwmdyNyInEhbiFmIVghVSFWtnmxfKyDpIyglJ2am6GWmJCLjIeLhYmJiYqFh4GEf4V5iXCKZIZYhUeENYImfih1InQhdSFzIVshViJTvn25g7GOqJuiq6CwnLKYp5KYi5aIl4+VipSGkoSTgJV5kXCPZYtXi0eLNogmhCh+I4AhkCGfIWkjXSdcuoi1j62bp6mgvp7EmseYwpKniqWFpo2kiqOJoYevgat5nXCVZ5FYkkeUNZEmjCOLIoshkyGVIoEmbSxup5mooKasorifx5vSmNaX0o7Hg7+AwIu/iruJuIe7f7N3qnCgaJxan0ijNKUmpCOsI6EilyGPI3gpdS92ha2TsZy+nsye053WnNWZ04vMf8l8yIfFiMCFv4O+erlztG6yZrRbtEu1NbQrtSOzIqshpCKbJHQrey+AabiFuJTCm86e1KDWm9OX0ojQe9d41oPIhsGCwX3Dc8Jvv2nFZs1hyVfJRM05zia2Iq0ipySeLH0uhDCHa7R/tY28lcWazJvOmM6Tz4jRedl42IDNg8d+xXjHc8lwy2vTZ9dk117YTdU70Ci4JK8kqiigMIcwjjCQdKeArom0kLuUwJXElMaQyInNf9N/04PNhciCynzLd8tzz27Xatpk2l7bUtpC1jPQKMEnuCupMZcxmjGcf6GCpoitjLKRuJK7kb2PwIvDiMmGzIjNidCHz4PDfMp10G/Xatpk21zbUdpE2DbWKs8nyCu8MLExqzKogpiDoIami6yOsZC0kbaQtY+9jMKMx43MjtGMz4jCf8p40XHWatpk21zaUdhF1jjWK9Mo0CzGMMAztzSzfZWAmYWiiaiNrZCwkbGRspC4kL6PwpHIkc6QzorJgsx70HPVbNll2VzYUtZG1jrVLNYp0yzMMcQ1vja6aIp4l4Cfh6aOrJGvkrCRsZK2kbqTv5LDlMiSyo3Ihcx+0HbUbtdm113VU9VJ0z3UL9QrzC7NNMc4wzu/Y6Bwnn2hhqWNq5Ctka6TsZKzlLiTu5a/lcKVx5DJiMuAz3jUcNZn1V/UVtJM0kLQN9E0yjXJOMo8x0K/ap5zn32hhaWNqo+rkq6Rr5Szk7WWuZa7mb6ZwJPFismCznnUcdVo1GDSWNFPz0bPP807yzrJO9E/z065cJ92n32ihaWKqI+rkK2TsJKxk7SVtpm5m7qcvJXBjMeCzXrScdRp02DTWdBTz0nNQsw+yT3HP8ZFwmmd",
  lut: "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"
};
const roomVertex = `#version 300 es
in vec2 a;out vec2 s;uniform vec4 frame;
void main(){s=vec2((a.x*.5+.5)*frame.x,(.5-a.y*.5)*frame.y)-frame.zw;gl_Position=vec4(a,0.,1.);}`;
const textureVertex = `#version 300 es
in vec2 a;out vec2 t;void main(){t=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const registerDetail = `#version 300 es
precision highp float;in vec2 t;out vec4 o;
uniform sampler2D big,grid,lut;uniform vec4 region;uniform vec4 fit;uniform vec3 cells;uniform vec2 whole;
vec3 row(vec2 p,float g){return texture(lut,(vec2(g*cells.z+p.x,p.y)+.5)/vec2(cells.z*cells.z,cells.z)).rgb;}
void main(){
  vec2 q=t*region.zw,shift=(texture(grid,(q/20.+.5)/cells.xy).rg*255.-128.)/10.;
  vec3 c=texture(big,((region.xy+q+shift-fit.zw)*fit.x+whole)/fit.y).rgb*(cells.z-1.);
  float g=min(floor(c.g),cells.z-2.);o=vec4(mix(row(c.rb,g),row(c.rb,g+1.),c.g-g),1.);
}`;
const roomFragment = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 s;out vec4 o;
uniform sampler2D plate,empty,shut,fine,field,props,near4,near1;
uniform vec3 eye;uniform float yaw,focal,sharp,grain,air,walk;
uniform vec2 swing,anchor,spot,linen;uniform float size,ratio;
uniform vec4 at0[4],at1[4],turn[4];
const vec2 V=vec2(${vanishingPoint[0]}.,${vanishingPoint[1]}.),P=vec2(1344.,756.);const float F=${vanishingPoint[2]}.;
const vec4 R=vec4(470.,113.,580.,560.);
const vec3 WN=vec3(.38360,0.,-.92350),ALONG=vec3(.92350,0.,.38360),WALL=vec3(0.,0.,4.971);
const vec3 H1=vec3(-.498,0.,4.764),H2=vec3(.392,0.,5.134);

vec2 at(vec3 p){return V+F*p.xy/p.z;}
float mir(float x,float n){x=mod(x,2.*n);return x<n?x:2.*n-x;}
vec3 lod(sampler2D t,vec2 uv,float density,float mag){return textureLod(t,uv,max(0.,log2(density/mag))).rgb;}

// 真迹细节用在哪里、用多少：离得够近才用；镜子和小风景另外挂上去；最下面几条和底图对不齐，不用。
float detail(vec2 q,float mag){
  vec2 e=min(q-R.xy,R.xy+R.zw-q);
  float w=smoothstep(0.,9.,min(e.x,e.y))*smoothstep(1.12,1.9,mag)*sharp*(1.-smoothstep(505.,545.,q.y));
  w*=smoothstep(-3.,3.,max(abs(q.x-637.)-35.,abs(q.y-210.)-70.));
  w*=smoothstep(-3.,3.,max(abs(q.x-899.)-55.,abs(q.y-198.)-64.));
  return w*(1.-smoothstep(985.,1015.,q.x)*(1.-smoothstep(222.,236.,q.y)));
}
// 颜色对照是按大块颜色算的，细的深色线会变淡；把每一笔和周围的差别拉回来。
vec3 close(vec2 q,float mag){vec2 u=(q-R.xy)/R.zw;vec3 c=lod(fine,u,grain,mag),m=textureLod(fine,u,log2(grain*7.)).rgb;
  c=max(m+(c-m)*vec3(1.55),0.);float l=dot(c,vec3(.299,.587,.114));return max(l+(c-l)*1.12,0.)*mix(.90,1.,smoothstep(.0,.55,l));}
vec3 paint(vec2 q,float mag){
  vec3 c=lod(plate,q/P,1.,mag);float w=detail(q,mag);
  return w>.002?mix(c,close(q,mag),w):c;
}
float hidden(vec2 q){return smoothstep(.03,.6,textureLod(near1,q/P,0.).b);}

// 搬开家具以后的屋子。0 地板 1 天花板 2 左墙 3 右墙 4 后墙
vec3 shell(vec3 p,int face,float mag){
  vec2 q=at(p);float h=hidden(q);vec3 c=h<1.?paint(q,mag):vec3(0.);
  if(h>0.){
    vec3 e=lod(empty,q/P,2.,mag);
    if(mag>2.&&sharp>0.&&face!=1){ // 近看时，补上同一面墙上的笔触
      vec2 u=face==0?vec2(690.+mir(q.x-690.,110.),462.+mir(q.y-462.,38.)):vec2(823.+mir(q.x-823.,21.),114.+mir(q.y-114.,140.));
      e+=(close(u,mag)-textureLod(fine,(u-R.xy)/R.zw,5.).rgb)*.8*smoothstep(2.,3.4,mag)*sharp;
    }
    if(face==0)e*=mix(1.,.66,smoothstep(.0,.16,p.x-.481-.0647*p.z)*smoothstep(2.05,2.3,p.z));
    c=mix(c,e,h);
  }
  return c;
}
// 挂在墙上、被风吹着晃的四样东西
void hang(inout vec3 c,vec2 q,int face,float mag){
  for(int i=0;i<4;i++){
    if((i==0||i==3)!=(face==4))continue;
    vec4 A=at0[i],T=turn[i];vec2 d=q-T.xy-vec2(T.w,0.);float n=sin(T.z),k=cos(T.z);
    vec2 u=(vec2(k*d.x+n*d.y,k*d.y-n*d.x)+T.xy-A.xy)/A.zw;
    if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)continue;
    vec4 t=textureLod(props,at1[i].xy+u*at1[i].zw,max(0.,log2(4./mag)));c=c*(1.-t.a)+t.rgb;
  }
}
// 立着的一块：z = k.x + k.y * x
bool stand(vec3 d,vec2 k,out vec3 p,out float mag){
  float t=(k.x+k.y*eye.x-eye.z)/(d.z-k.y*d.x);p=eye+d*t;mag=focal/F*p.z/max(t,.001);return t>.03&&p.z>.4;}
float edge(float m,float mag){float e=clamp(1.1/mag,.05,.5);return smoothstep(.5-e,.5+e,m);}
void board(inout vec3 c,vec3 d,vec2 k,int layer){
  vec3 p;float mag;if(!stand(d,k,p,mag))return;vec2 q=at(p);if(q.x<440.||q.y<280.||q.x>1300.||q.y>690.)return;
  vec3 A=textureLod(near4,q/P,0.).rgb;
  float m=edge(layer==0?A.r:layer==1?A.g:layer==2?A.b:textureLod(near1,q/P,0.).g,mag);
  if(m>.003)c=mix(c,paint(q,mag),m);
}
// 床：侧面、床面、床头各是一块平面。被床尾板挡住的那一片，用看得见的红被子和白床单补上。
vec3 quilt(vec3 p,float mag){
  float line=min(3.53+1.6*(p.x-.867),3.88+.08*(p.x-1.09))+.03*sin(p.x*9.);
  vec3 red=paint(vec2(921.+mir(p.x*190.,50.),400.+mir(p.z*64.,70.)),mag),white=paint(vec2(900.+mir(p.x*150.,58.),363.+mir(p.z*70.,9.)),mag);
  return mix(red,white,smoothstep(-.03,.03,p.z-line));
}
// 枕边的床单被风掀起一角
vec2 cloth(vec2 q){float u=clamp((q.x-892.)/84.,0.,1.);q.y-=linen.x*sin(3.1416*u)*(-2.5+2.5*sin(linen.y-u*5.))*smoothstep(350.,364.,q.y)*smoothstep(424.,392.,q.y);return q;}
void bed(inout vec3 c,vec3 d){
  float best=1e9,m=0.;vec3 k=vec3(0.),p;float mag;
  if(stand(d,vec2(4.36,.2515),p,mag)){vec2 q=at(p);if(q.x>868.&&q.x<1075.&&q.y>285.&&q.y<470.&&(p.y<.43||q.x<897.)){
    float a=edge(textureLod(near1,q/P,0.).r,mag);if(a>.003){best=dot(p-eye,d);m=a;k=paint(q,mag);
      if(textureLod(near1,q/P,0.).g>.4)k=paint(vec2(908.+mir((q.x-985.)*.8,48.),335.+mir(q.y-345.,17.)),mag);}}}
  float t=(.40-eye.y)/d.y;
  if(d.y>0.&&t>.03){p=eye+d*t;float in1=p.x-.481-.0647*p.z;if(in1>0.&&p.z>2.12&&p.z<4.37+.2515*p.x&&p.x<1.44&&dot(p-eye,d)<best){
    mag=focal/F*p.z/t;vec2 q=at(p);float far=max(smoothstep(966.,974.,q.x),smoothstep(.2,.6,textureLod(near1,q/P,0.).g));
    vec3 v=far<1.?paint(cloth(q),mag):vec3(0.);if(far>0.)v=mix(v,quilt(p,mag),far);
    float a=max(m,smoothstep(0.,.006,in1));best=dot(p-eye,d);k=v;m=a;}}
  t=(.481+.0647*eye.z-eye.x)/(d.x-.0647*d.z);
  if(t>.03){p=eye+d*t;if(p.z>2.1&&p.z<4.62&&p.y>.385&&p.y<1.&&dot(p-eye,d)<best){
    mag=focal/F*p.z/t;vec2 q=at(p);vec2 u=vec2(min(q.x,972.),q.y);
    float a=edge(textureLod(near1,u/P,0.).r,mag)*smoothstep(.385,.40,p.y);if(q.x>972.)a*=1.-smoothstep(.87,.89,p.y);
    if(a>.003){k=mix(k,paint(cloth(u),mag),a);m=max(m,a);}}}
  if(m>.003)c=mix(c,k,m);
}
// 窗洞，按底图像素量：里面为正
float hole(vec2 q){return min(min(q.x-mix(675.,679.,(q.y-97.)/211.),mix(813.,817.,(q.y-98.)/209.)-q.x),min(q.y-97.5,309.5-q.y));}
vec3 outside(){vec2 u=spot+(s-anchor)/size;u.y/=ratio;u=abs(mod(u+1.,2.)-1.);return textureLod(field,u,max(0.,log2(float(textureSize(field,0).x)/size))).rgb;}
vec3 leafPaint(vec2 q,float mag){
  vec3 c=lod(shut,(q-vec2(668.,90.))/vec2(156.,228.),1.,mag);
  float w=smoothstep(0.,8.,q.y-114.)*smoothstep(1.12,1.9,mag)*sharp;return w>.002?mix(c,close(q,mag),w):c;
}
vec3 wood(float along,float across,float mag){return leafPaint(vec2(742.+mir(across,7.),118.+mir(along,180.)),mag);}
// 打开的窗扇：u 从合页到把手
void leaf(inout vec3 c,vec3 d,vec3 hinge,vec3 way,float from,float dir,float wide,float light){
  vec3 n=vec3(-way.z,0.,way.x);float t=dot(n,hinge-eye)/dot(n,d);if(t<.03)return;
  vec3 p=eye+d*t;float u=dot(p-hinge,way)/.482;if(u<0.||u>1.)return;
  float y=V.y+F*p.y/hinge.z,low=309.5;if(y<97.||y>low)return;
  float mag=focal/F*hinge.z/t,e=smoothstep(0.,.02,u)*smoothstep(1.,.975,u)*smoothstep(97.,98.5,y)*smoothstep(low,low-1.5,y);
  c=leafPaint(vec2(from+dir*wide*u,y),mag)*light*mix(.55,1.,e);
}
vec3 soft(vec3 b,vec3 k){vec3 d=mix(((16.*b-12.)*b+4.)*b,sqrt(b),step(.25,b));return mix(b-(1.-2.*k)*b*(1.-b),b+(2.*k-1.)*(d-b),step(.5,k));}

void main(){
  if(walk>.9995){o=vec4(outside(),1.);return;}
  float cy=cos(yaw),sy=sin(yaw);vec2 v=s/focal;vec3 d=vec3(cy*v.x+sy,v.y,cy-sy*v.x);
  float best=1e9,t;int face=4;
  if(d.y>0.){t=(1.-eye.y)/d.y;if(t<best){best=t;face=0;}}else{t=(-1.175-eye.y)/d.y;if(t<best){best=t;face=1;}}
  if(d.x<0.){t=(-.918-eye.x)/d.x;if(t<best){best=t;face=2;}}else{t=(1.658-eye.x)/d.x;if(t<best){best=t;face=3;}}
  float facing=dot(d,WN);t=dot(WALL-eye,WN)/facing;
  vec3 pw=eye+d*t;vec2 qw=at(pw);float open=step(.02,swing.x),inside=t>0.?hole(qw):-1.;
  if(t>0.&&(t<best+.02||inside>0.)){best=t;face=4;}
  vec3 p=eye+d*best,c;vec2 q=at(p);float mag=focal/F*p.z/best,glow=1.;
  if(face==4&&inside>0.&&open>0.){
    // 先看见窗框的厚度，再看见外面
    vec3 p2=eye+d*(dot(WALL-WN*.085-eye,WN)/facing)+WN*.085;vec2 q2=at(p2);float through=hole(q2);
    if(through>0.){c=outside()*mix(1.,.70+.30*smoothstep(0.,10.,through),1.-smoothstep(.72,.95,walk));glow=1.-smoothstep(.0,.35,walk);}
    else{bool sill=q2.y>309.5||q2.y<97.5;float deep=clamp(-through/6.,0.,1.);
      c=(sill?wood((q.x-675.)*1.3,-through*1.2,mag):wood(q.y-97.,-through*1.2,mag))*(q2.y>309.5?1.45:q2.y<97.5?.55:q2.x<746.?.8:1.15)*mix(1.,.62,deep);}
  }else{
    c=shell(p,face,mag);
    if(face>2)hang(c,q,face,mag);
    if(face==4&&open>0.)c*=1.-.30*open*smoothstep(.0,1.5,swing.x)*exp(-max(0.,-inside)/9.)*step(q.y,322.);
    if(eye.z>.02){float seam=face==4?1.-p.y:face==0?dot(WALL-p,WN):9.;c*=mix(vec3(.52,.60,.80),vec3(1.),smoothstep(.0,.035,abs(seam)));}
  }
  if(open>0.){
    leaf(c,d,H1,cos(swing.x)*ALONG+sin(swing.x)*WN,676.,1.,76.,.94);
    leaf(c,d,H2,sin(swing.y)*WN-cos(swing.y)*ALONG,814.,-1.,62.,1.04);
  }
  board(c,d,vec2(4.034,.4154),2);
  board(c,d,vec2(4.108,.4154),1);
  bed(c,d);
  board(c,d,vec2(1.918,.2515),3);
  board(c,d,vec2(2.15,0.),0);
  // 窗开以后照进来的光
  if(air>0.){
    float a1=max(0.,1.-length((q/P-vec2(.57,.45))/vec2(.24,.46))),a2=max(0.,1.-length((q/P-vec2(.64,.85))/vec2(.19,.23)))*(1.-a1),a=a1+a2;
    if(a>0.)c=mix(c,soft(c,(vec3(1.,.906,.573)*a1+vec3(1.,.851,.439)*a2)/a),a*air*glow);
  }
  o=vec4(c,1.);
}`;
const placements = [{
  box: [604, 177, 64, 99],
  pivot: [636, 163.3],
  turn: 1.15,
  slide: .4
}, {
  box: [1020, 76, 102, 147],
  pivot: [1061, 79],
  turn: .6,
  slide: 0
}, {
  box: [1118, 36, 114, 153],
  pivot: [1175, 51.6],
  turn: .95,
  slide: .35
}, {
  box: [844, 142, 114, 110],
  pivot: [898.5, 148.5],
  turn: 1,
  slide: 0
}];
const resolution = 4;
const atlasSize = [placements.reduce((s, {
  box: e
}) => s + e[2] * resolution, 0), 153 * resolution];
const decodeBytes = s => Uint8Array.from(atob(s), e => e.charCodeAt(0));
const surface = (s, e) => {
  const n = document.createElement("canvas");
  n.width = s;
  n.height = e;
  return [n, n.getContext("2d")];
};
function makeMask(s, e) {
  const [n, a] = surface(2688, 1512);
  a.fillRect(0, 0, 2688, 1512);
  a.scale(2, 2);
  a.globalCompositeOperation = "lighter";
  a.lineJoin = "round";
  s.forEach((r, l) => {
    a.fillStyle = a.strokeStyle = ["#f00", "#0f0", "#00f"][l];
    a.beginPath();
    for (const u of r) {
      furniture[u].forEach(([f, p], d) => d ? a.lineTo(f, p) : a.moveTo(f, p));
      a.closePath();
    }
    a.fill();
    r.length > 1 && (a.lineWidth = e * 2, a.stroke());
  });
  return n;
}
function WalkCanvas(props) {
  const mount = React.useRef(null);
  const current = React.useRef(props);
  current.current = props;
  const draw = React.useRef(() => {});
  React.useLayoutEffect(() => {
    const container = mount.current;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false
    });
    if (!gl) return;
    canvas.className = "h-full w-full";
    container.append(canvas);
    const compile = (Z, K) => {
      const B = gl.createProgram();
      for (const [Me, Ve] of [[gl.VERTEX_SHADER, Z], [gl.FRAGMENT_SHADER, K]]) {
        const z = gl.createShader(Me);
        gl.shaderSource(z, Ve);
        gl.compileShader(z);
        gl.getShaderParameter(z, gl.COMPILE_STATUS) || console.error(gl.getShaderInfoLog(z));
        gl.attachShader(B, z);
      }
      gl.bindAttribLocation(B, 0, "a");
      gl.linkProgram(B);
      const le = new Map();
      return {
        program: B,
        at: Me => (le.has(Me) || le.set(Me, gl.getUniformLocation(B, Me)), le.get(Me))
      };
    };
    const shader = compile(roomVertex, roomFragment);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const layers = ["plate", "empty", "shut", "fine", "field", "props", "near4", "near1"];
    const textures = Object.fromEntries(layers.map(Z => {
      const K = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, K);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return [Z, K];
    }));
    const parameters = () => {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const upload = (Z, K, B = false) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[Z]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, B);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, K);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      parameters();
    };
    let alive = true;
    let ready = false;
    let width = 1;
    let height = 1;
    let density = resolution;
    let detailStart = 0;
    let fieldWidth = 0;
    let frame = 0;
    const invalidate = () => {
      alive && !frame && (frame = requestAnimationFrame(() => {
        frame = 0;
        render();
      }));
    };
    const [atlas, ctx] = surface(...atlasSize);
    const [mirror, leftFrame, rightFrame, landscape] = [surface(58 * resolution, 93 * resolution)[0], surface(94 * resolution, 134 * resolution)[0], surface(106 * resolution, 145 * resolution)[0], surface(396, Math.round(396 / landscapeAspect))[0]];
    const refreshAtlas = () => {
      if (!alive) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ...atlasSize);
      ctx.imageSmoothingQuality = "high";
      let Z = 0;
      const K = (Me, Ve) => {
        const [z, te, ge] = placements[Me].box;
        ctx.setTransform(resolution, 0, 0, resolution, Z - z * resolution, -te * resolution);
        Ve();
        Z += ge * resolution;
      };
      const B = (Me, Ve, z, te) => Object.assign(ctx, {
        shadowColor: Me,
        shadowOffsetX: Ve * resolution,
        shadowOffsetY: z * resolution,
        shadowBlur: te * 2 * resolution
      });
      const le = (...Me) => {
        B("transparent", 0, 0, 0);
        ctx.beginPath();
        Me.forEach(Ve => ctx.lineTo(...Ve));
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#2c261edb";
        ctx.stroke();
      };
      K(0, () => ctx.drawImage(mirror, 607, 180, 58, 93));
      K(1, () => {
        le([1038, 120], [1061, 79], [1093, 100]);
        const [Me, Ve] = surface(leftFrame.width, leftFrame.height);
        [[6, 25], [70, 4], [74, 6], [96, 79], [93, 83], [26, 95], [22, 92]].forEach(([z, te]) => Ve.lineTo(z / 100 * Me.width, te / 100 * Me.height));
        Ve.clip();
        Ve.drawImage(leftFrame, 0, 0);
        B("rgba(24,17,11,.30)", 2, 4, 1.5);
        ctx.drawImage(Me, 1024, 85, 94, 134);
      });
      B("transparent", 0, 0, 0);
      K(2, () => ctx.drawImage(rightFrame, 1122, 40, 106, 145));
      K(3, () => {
        le([871.5, 182], [898.5, 148.5], [929.5, 182]);
        B("rgba(16,20,40,.42)", 1.2, 2.4, .8);
        ctx.drawImage(landscape, 852, 177.8, 99, 99 / landscapeAspect);
      });
      B("transparent", 0, 0, 0);
      upload("props", atlas, true);
      invalidate();
    };
    const disposers = [paintPortrait(leftFrame, leftPortrait, refreshAtlas), paintPortrait(rightFrame, rightPortrait, refreshAtlas), paintLandscape(landscape, refreshAtlas)];
    const setField = Z => {
      !alive || Z.naturalWidth <= fieldWidth || (fieldWidth = Z.naturalWidth, upload("field", Z), invalidate());
    };
    Promise.all([loadImage("/assets/scenes/act1-bedroom-wall.jpg"), loadImage("/assets/scenes/act1-bedroom-empty.jpg"), loadImage("/assets/scenes/act1-bedroom-base.jpg"), loadImage("/assets/paintings/learnloop-harvest.webp"), loadImage("/assets/props/wall-mirror.png")]).then(([Z, K, B, le, Me]) => {
      if (!alive) return;
      upload("plate", Z);
      upload("empty", K);
      const [Ve, z] = surface(156, 228);
      z.drawImage(B, 668, 90, 156, 228, 0, 0, 156, 228);
      upload("shut", Ve);
      setField(le);
      const te = mirror.getContext("2d");
      te.imageSmoothingQuality = "high";
      te.drawImage(Me, 0, 0, mirror.width, mirror.height);
      upload("near4", makeMask([["chairL"], ["table"], ["chairR"]], 0));
      upload("near1", makeMask([["bed"], ["foot"], Object.keys(furniture)], 5.5));
      refreshAtlas();
      ready = true;
      render();
      current.current.onReady();
    }).catch(() => {});
    loadPainting(fieldIndex).then(setField).catch(() => {});
    const small = Math.min(innerWidth, innerHeight) < 600;
    getDetail().then(Z => {
      if (!alive) return;
      const {
        region: K,
        scale: B,
        origin: le,
        cols: Me,
        rows: Ve,
        steps: z,
        grid: te,
        lut: ge
      } = registration;
      density = small ? 2 : resolution;
      const de = compile(textureVertex, registerDetail);
      const we = [];
      const Ce = (We, nt, St, ft = false) => {
        const W = gl.createTexture();
        we.push(W);
        gl.activeTexture(gl.TEXTURE0 + We);
        gl.bindTexture(gl.TEXTURE_2D, W);
        St();
        parameters();
        ft || gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(de.at(nt), We);
      };
      const tt = K[2] * density;
      const be = K[3] * density;
      gl.useProgram(de.program);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      Ce(1, "big", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Z), true);
      Ce(2, "grid", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, Me, Ve, 0, gl.RG, gl.UNSIGNED_BYTE, decodeBytes(te)));
      Ce(3, "lut", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, z * z, z, 0, gl.RGB, gl.UNSIGNED_BYTE, decodeBytes(ge)));
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.uniform4f(de.at("region"), ...K);
      gl.uniform4f(de.at("fit"), B, 3840, 757, 291);
      gl.uniform2f(de.at("whole"), ...le);
      gl.uniform3f(de.at("cells"), Me, Ve, z);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.fine);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tt, be, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const Oe = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, Oe);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures.fine, 0);
      gl.viewport(0, 0, tt, be);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(Oe);
      parameters();
      we.forEach(We => gl.deleteTexture(We));
      gl.deleteProgram(de.program);
      detailStart = performance.now();
      invalidate();
    }).catch(() => {});
    function render() {
      const {
        progress: progress,
        left: left,
        drift: drift,
        sway: sway,
        open: open,
        air: air,
        linen: linen
      } = current.current;
      if (!alive || !ready || progress > AT_WINDOW + .014 || !width || !height) return;
      const cover = Math.max(width, height * 16 / 9);
      const scale = cover / 1344;
      const camera = cameraAt(progress, width, height, left, (height - cover * 9 / 16) / 2, scale);
      const {
        program: program,
        at: uniform
      } = shader;
      const sharp = detailStart ? smoothstep((performance.now() - detailStart) / 500) : 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform4f(uniform("frame"), width, height, camera.cx + drift[0], camera.cy + drift[1]);
      gl.uniform3f(uniform("eye"), ...camera.eye);
      gl.uniform1f(uniform("yaw"), camera.yaw);
      gl.uniform1f(uniform("focal"), camera.focal);
      gl.uniform1f(uniform("walk"), camera.u);
      gl.uniform1f(uniform("size"), camera.size);
      gl.uniform1f(uniform("ratio"), paintings[fieldIndex].ratio);
      gl.uniform2f(uniform("anchor"), camera.anchor[0] - drift[0], camera.anchor[1] - drift[1]);
      gl.uniform2f(uniform("spot"), ...camera.field);
      gl.uniform2f(uniform("swing"), open[0] * 126 * Math.PI / 180, open[1] * 84 * Math.PI / 180);
      gl.uniform2f(uniform("linen"), ...linen);
      gl.uniform1f(uniform("air"), air);
      gl.uniform1f(uniform("sharp"), sharp);
      gl.uniform1f(uniform("grain"), density);
      let offset = 0;
      gl.uniform4fv(uniform("at0"), placements.flatMap(({
        box: Oe
      }) => Oe));
      gl.uniform4fv(uniform("at1"), placements.flatMap(({
        box: Oe
      }) => {
        const We = offset;
        offset += Oe[2] * resolution;
        return [We / atlasSize[0], 0, Oe[2] * resolution / atlasSize[0], Oe[3] * resolution / atlasSize[1]];
      }));
      gl.uniform4fv(uniform("turn"), placements.flatMap(({
        pivot: Oe,
        turn: We,
        slide: nt
      }, St) => [...Oe, sway[St].rot * We * Math.PI / 180, sway[St].dx * nt / scale]));
      layers.forEach((Oe, We) => {
        gl.activeTexture(gl.TEXTURE0 + We);
        gl.bindTexture(gl.TEXTURE_2D, textures[Oe]);
        gl.uniform1i(uniform(Oe), We);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      detailStart && sharp < 1 && invalidate();
    }
    draw.current = render;
    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      const Z = Math.min(devicePixelRatio, 1.5, Math.sqrt(27e5 / (width * height)));
      canvas.width = Math.round(width * Z);
      canvas.height = Math.round(height * Z);
      render();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => {
      var Z;
      alive = false;
      cancelAnimationFrame(frame);
      disposers.forEach(K => K());
      window.removeEventListener("resize", resize);
      (Z = gl.getExtension("WEBGL_lose_context")) == null || Z.loseContext();
      canvas.remove();
    };
  }, []);
  React.useLayoutEffect(() => {
    draw.current();
  });
  return jsxRuntime.jsx("div", {
    ref: mount,
    className: "absolute inset-0"
  });
}
function WallPortrait({
  of: s,
  height: e,
  ...n
}) {
  const a = React.useRef(null);
  React.useLayoutEffect(() => paintPortrait(a.current, s), [s]);
  return jsxRuntime.jsx("canvas", {
    ref: a,
    width: s.width * 4,
    height: e * 4,
    "aria-hidden": true,
    ...n
  });
}
const Bedroom = ({
  theaterProgress: progress,
  pointer: pointer,
  reducedMotion: reducedMotion,
  onJumpToTheaterProgress: onJump
}) => {
  const landscapeRef = React.useRef(null);
  React.useLayoutEffect(() => landscapeRef.current ? paintLandscape(landscapeRef.current) : void 0, [reducedMotion]);
  const time = Math.min(1, progress / .4);
  const introOpacity = 1 - smoothstep(rangeProgress(time, .05, .19));
  const introLift = smoothstep(rangeProgress(time, .05, .19)) * -28;
  const {
    w: width,
    h: height
  } = useViewport();
  const cover = Math.max(width, height * 16 / 9);
  const coverHeight = cover * 9 / 16;
  const home = (width - cover) * .8;
  const pan = reducedMotion ? 0 : smoothstep(rangeProgress(progress, .012, .048));
  const left = home + Math.max(0, width * .37 - home - cover * .556) * pan;
  const gust = reducedMotion ? 0 : smoothstep(rangeProgress(progress, .051, .086)) * (1 - smoothstep(rangeProgress(progress, .112, .168)));
  const shake = (K, B, le) => mistralOscillation((progress - le) * 22, K * gust * smoothstep(rangeProgress(progress, le, le + .021)), B);
  const mirror = shake(.65, 1.9, .051);
  const rightFrame = shake(.9, 4.6, .077);
  const leftFrame = shake(.9, 3.4, .062);
  const landscape = shake(1.5, 6.1, .069);
  const roomOpacity = reducedMotion ? 1 - smoothstep(rangeProgress(progress, .171, .201)) : 1;
  const drift = reducedMotion ? 0 : (1 - smoothstep(rangeProgress(progress, .012, .065))) * 5;
  const offsetX = -pointer.x * drift;
  const offsetY = -pointer.y * drift;
  const scale = cover / 1344;
  const top = (height - coverHeight) / 2;
  const approach = 1 - smoothstep(Math.hypot(((1 + pointer.x) * width / 2 - offsetX - left) / scale - 745, ((1 + pointer.y) * height / 2 - offsetY - top) / scale - 200) / 168);
  const scrim = reducedMotion ? roomOpacity : 1 - smoothstep(rangeProgress(progress, .07, WALK_START + .004));
  const [ready, setReady] = React.useState(false);
  const onReady = React.useCallback(() => setReady(true), []);
  const visible = !reducedMotion && progress < AT_WINDOW + .014;
  const fallback = roomOpacity > .004 && (reducedMotion || !ready && progress < AT_WINDOW);
  const camera = cameraAt(progress, width, height, left, top, scale);
  return jsxRuntime.jsxs("div", {
    className: "fixed inset-0 h-screen w-screen overflow-hidden bg-[#17488A]",
    children: [jsxRuntime.jsxs("div", {
      className: "pointer-events-none absolute inset-0",
      style: {
        transform: `scale(${1.02 + time * .025}) translateY(${-time * 14}px)`
      },
      children: [jsxRuntime.jsx("img", {
        src: "/assets/scenes/act2-cobalt-backdrop.jpg",
        alt: "",
        className: "h-full w-full object-cover"
      }), jsxRuntime.jsx("div", {
        className: "absolute inset-0",
        style: {
          background: "radial-gradient(circle at 38% 60%, rgba(54,122,200,0.14) 0%, rgba(11,32,70,0.26) 100%)"
        }
      })]
    }), fallback && jsxRuntime.jsx("div", {
      className: "pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden",
      style: {
        opacity: roomOpacity,
        transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
        willChange: "transform, opacity"
      },
      children: jsxRuntime.jsxs("div", {
        className: "relative shrink-0",
        style: {
          width: cover,
          left: left - (width - cover) / 2,
          height: "max(100vh, calc(100vw * 9 / 16))"
        },
        children: [jsxRuntime.jsx("img", {
          src: "/assets/scenes/act1-bedroom-wall.jpg",
          alt: "Van Gogh's Bedroom in Arles — The Yellow House",
          className: "h-full w-full object-cover"
        }), !reducedMotion && jsxRuntime.jsx(StaticWindow, {
          progress: progress,
          cover: cover,
          approach: approach
        }), jsxRuntime.jsx("img", {
          src: "/assets/props/wall-mirror.png",
          alt: "",
          className: "pointer-events-none absolute",
          style: {
            left: "45.1637%",
            top: "23.8095%",
            width: "4.3155%",
            height: "12.3016%",
            transformOrigin: "50% -18%",
            transform: `translate3d(${mirror.dx * .4}px, 0, 0) rotate(${mirror.rot * 1.15}deg)`
          }
        }), jsxRuntime.jsx("svg", {
          className: "absolute inset-0 h-full w-full",
          viewBox: "0 0 1344 756",
          "aria-hidden": true,
          children: jsxRuntime.jsx("path", {
            d: "M1038 120L1061 79L1093 100",
            fill: "none",
            stroke: "#2c261e",
            strokeWidth: "1.2",
            opacity: ".86"
          })
        }), jsxRuntime.jsx("div", {
          className: "absolute",
          style: {
            left: "76.1905%",
            top: "11.2434%",
            width: "6.9940%",
            height: "17.7249%",
            transformOrigin: "39.4% -4.5%",
            transform: `rotate(${leftFrame.rot * .6}deg)`,
            filter: "drop-shadow(2px 4px 3px rgba(24,17,11,0.30))"
          },
          children: jsxRuntime.jsx(WallPortrait, {
            of: leftPortrait,
            height: 134,
            className: "h-full w-full",
            style: {
              clipPath: "polygon(6% 25%,70% 4%,74% 6%,96% 79%,93% 83%,26% 95%,22% 92%)"
            }
          })
        }), jsxRuntime.jsx(WallPortrait, {
          of: rightPortrait,
          height: 145,
          className: "pointer-events-none absolute",
          style: {
            left: "83.4821%",
            top: "5.2910%",
            width: "7.8869%",
            height: "19.1799%",
            transformOrigin: "50% 8%",
            transform: `translate3d(${rightFrame.dx * .35}px, 0, 0) rotate(${rightFrame.rot * .95}deg)`
          }
        }), jsxRuntime.jsxs("div", {
          className: "absolute inset-0",
          style: {
            transformOrigin: "66.8527% 19.6429%",
            transform: `rotate(${landscape.rot}deg)`
          },
          children: [jsxRuntime.jsx("svg", {
            className: "absolute inset-0 h-full w-full",
            viewBox: "0 0 1344 756",
            "aria-hidden": true,
            children: jsxRuntime.jsx("path", {
              d: "M871.5 182L898.5 148.5L929.5 182",
              fill: "none",
              stroke: "#2c261e",
              strokeWidth: "1.2",
              opacity: ".86"
            })
          }), jsxRuntime.jsx("canvas", {
            ref: landscapeRef,
            width: 396,
            height: Math.round(396 / landscapeAspect),
            "aria-hidden": true,
            className: "absolute",
            style: {
              left: "63.3929%",
              top: "23.5185%",
              width: "7.3661%",
              filter: "drop-shadow(1.2px 2.4px 1.6px rgba(16,20,40,0.42))"
            }
          })]
        })]
      })
    }), !reducedMotion && jsxRuntime.jsxs("div", {
      className: "pointer-events-none absolute inset-0 z-10",
      style: {
        visibility: visible ? "visible" : "hidden"
      },
      children: [jsxRuntime.jsx(WalkCanvas, {
        progress: progress,
        left: left,
        drift: [offsetX, offsetY],
        sway: [mirror, leftFrame, rightFrame, landscape],
        open: [shutterAngle(progress, approach, false), shutterAngle(progress, approach, true)],
        air: .84 * smoothstep(rangeProgress(progress, .036, .079)),
        linen: [smoothstep(rangeProgress(progress, .052, .08)) * (1 - smoothstep(rangeProgress(progress, .108, .14))), progress * 180],
        onReady: onReady
      }), jsxRuntime.jsx("div", {
        className: "absolute",
        style: {
          left: left,
          top: top,
          width: cover,
          height: coverHeight,
          transform: `translate3d(${offsetX + camera.cx - left - vanishingPoint[0] * scale}px,${offsetY}px,0) scale(${1 / (1 - Math.min(.75, camera.eye[2] / 3.4))})`,
          transformOrigin: `${vanishingPoint[0] / 13.44}% ${vanishingPoint[1] / 7.56}%`
        },
        children: jsxRuntime.jsx(DriftingPetals, {
          progress: progress,
          cover: cover
        })
      })]
    }), scrim > .004 && jsxRuntime.jsx("div", {
      className: "pointer-events-none absolute inset-0 z-15",
      style: {
        opacity: scrim,
        background: width < height ? "radial-gradient(ellipse at 14% 51%, #0c2946a8, #0d2e4c50 58%, transparent 90%)" : "linear-gradient(90deg, rgba(10,22,42,0.56) 0%, rgba(10,22,42,0.22) 40%, rgba(10,22,42,0) 72%)"
      }
    }), introOpacity > .01 && jsxRuntime.jsxs("section", {
      "aria-label": "Act I — Bedroom in Arles",
      className: "pointer-events-none absolute inset-0 z-20",
      style: {
        opacity: introOpacity,
        transform: `translate3d(0, ${introLift}px, 0)`
      },
      children: [jsxRuntime.jsxs("div", {
        className: "bedroom-intro",
        children: [jsxRuntime.jsxs("p", {
          className: "bedroom-identity",
          children: [jsxRuntime.jsx("span", {
            children: RESUME_SCRIPT.act1.identity
          }), jsxRuntime.jsx("span", {
            children: RESUME_SCRIPT.act1.focus
          })]
        }), jsxRuntime.jsx("h1", {
          children: RESUME_SCRIPT.act1.headline
        }), jsxRuntime.jsxs("figure", {
          className: "bedroom-quote",
          children: [jsxRuntime.jsx("blockquote", {
            children: RESUME_SCRIPT.act1.sublineTop
          }), jsxRuntime.jsx("figcaption", {
            children: RESUME_SCRIPT.act1.sublineBottom
          })]
        }), jsxRuntime.jsxs("button", {
          className: "bedroom-enter pointer-events-auto",
          type: "button",
          onClick: () => onJump(GALLERY_STOP),
          children: [RESUME_SCRIPT.act1.ctaLabel, jsxRuntime.jsx("span", {
            "aria-hidden": "true",
            children: "→"
          })]
        })]
      }), jsxRuntime.jsx("p", {
        className: "bedroom-footer",
        children: RESUME_SCRIPT.act1.footerCopy
      })]
    })]
  });
};
export { Bedroom };
