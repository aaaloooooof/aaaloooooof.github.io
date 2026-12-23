
  precision highp float;

  uniform sampler2D uImpastoTex;
  uniform sampler2D uMaskTex;
  uniform sampler2D uStudy;
  uniform float uChange;
  uniform vec3 uBrush[7];
  uniform vec3 uRelief;
  uniform vec2 uResolution;
  uniform vec2 uImageSize;   // (1344, 1496)
  uniform float uScrollPan;  // 0.0 (top starry sky) -> 1.0 (bottom sunflowers & Van Gogh)
  uniform float uScrape;     // 0.0 (all halftone) -> 1.0 (all golden impasto)
  uniform float uAtomize;    // 1.0 -> 0.0 subtle atomic condensation
  uniform vec2 uPointer;
  uniform vec4 uView;
  uniform sampler2D uArt;    // 画廊最后一幅《星空下的柏树路》：夜空里的星星和月亮取自这里
  uniform vec4 uArtAt;       // 它在长卷里的位置、宽，和自己的高宽比
  uniform vec3 uArtRim;
  uniform vec4 uArtOn;       // 画到了没有、露出来几成、化开几成、中间那颗星要不要盖住

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * valueNoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      amp *= 0.5;
    }
    return v;
  }

  
  const vec2 STAR=vec2(.25,.24),SMALL=vec2(.055,.41),MOON=vec2(.70,.085);
  float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}
  // 一圈圈绕着星星、月亮走的笔触。
  float ring(vec2 d){float r=length(d);vec2 u=d/max(r,.0001);return sn(vec2(r*30.,3.)+u*2.6)*.58+sn(vec2(r*84.,9.)+u*6.)*.42;}
  float arcs(vec2 p){vec2 a=p-STAR,b=p-MOON;return mix(ring(a),ring(b),smoothstep(-.06,.06,length(a)/1.5-length(b)));}
  vec2 remain(vec2 p,float melt,vec3 rim,float ratio){
    float n=arcs(p),d=min(length(p-STAR)/.180,min(length(p-MOON)/.118,length(p-SMALL)/.046));
    float q=d*(1.+1.05*(n-.5)),t=exp(mix(3.0,.0,melt));
    float left=1.-smoothstep(t*.72,t*1.26,q);
    vec3 e=mix(vec3(9.),vec3(1.-p.x,p.y,ratio-p.y)/max(rim,vec3(.0001)),step(.0005,rim));
    left*=smoothstep(.12,.88,min(e.x,min(e.y,e.z))+(n-.5)*.6+(sn(p*vec2(2.3,3.4)+7.)-.5)*.9);
    return vec2(left,smoothstep(max(t*.26,.86),max(t*.74,1.22),q)*smoothstep(0.,.16,melt));
  }
  // 染成夜色：越暗越靠近夜空的蓝，柏树的黑枝叶最先化掉。
  vec3 dusk(vec3 c,float melt,float blue){
    float l=dot(c,vec3(.299,.587,.114));
    blue=max(blue,(1.-smoothstep(.10,.30,l))*smoothstep(.45,1.,melt));
    return mix(c,mix(vec3(.040,.180,.385),vec3(.300,.520,.800),smoothstep(.12,1.,l)),blue);
  }
  // 长卷原来那两块星月裁边很硬，用旁边的天空盖掉，换上原画里的。
  vec3 night(vec2 uv, vec2 s) {
    vec3 c = texture2D(uImpastoTex, uv).rgb;
    vec2 p = (s-uArtAt.xy)/uArtAt.z;
    if (uArtOn.x <= 0. || p.y > uArtAt.w+.05 && s.y > .3) return c;
    float old = max(1.-smoothstep(.72,1.,length((s-vec2(.137,.126))/vec2(.066,.070))),
                    1.-smoothstep(.72,1.,length((s-vec2(.408,.108))/vec2(.056,.060))));
    old = max(old, uArtOn.w*(1.-smoothstep(.72,1.,length((s-vec2(.287,.132))/.046))));
    if (old > 0.) c = mix(c, texture2D(uImpastoTex, uv+vec2(.33,0.)).rgb, old);
    if (uArtOn.y <= 0.) return c;
    vec2 rest = remain(p, uArtOn.z, uArtRim, uArtAt.w);
    if (rest.x < .002) return c;
    vec2 q = 1.-abs(1.-abs(p/vec2(1.,uArtAt.w)));
    vec3 art = textureGrad(uArt, vec2(q.x,1.-q.y), dFdx(uv)*uArtOn.x/uArtAt.z, dFdy(uv)*uArtOn.x/uArtAt.z).rgb;
    return mix(c, dusk(art, uArtOn.z, rest.y), rest.x*uArtOn.y);
  }

  // Maps viewport UV into a sliding vertical window along our tall 1344x1496 scroll painting!
  vec2 tallScrollUv(vec2 uv, vec2 res, vec2 imgSize, float panDown) {
    // Crop toward the flowers on portrait screens instead of stretching them.
    float viewAspect = res.y / max(res.x, 1.0);
    float imgAspect = imgSize.y / max(imgSize.x, 1.0);
    float scaleX = min(1.0 / 1.035, 0.78 * imgAspect / viewAspect);
    float center = max(mix(.317,.405,smoothstep(.78,1.,panDown)), scaleX * 0.50 + 0.017);
    float u = (uv.x - 0.5) * scaleX + center - uPointer.x * 0.008;
    float windowFrac = viewAspect * scaleX / imgAspect;

    // WebGL v=1 is TOP of painting (Starry Night sky), v=0 is BOTTOM (Van Gogh & impasto mound).
    // At panDown = 0.0 -> show [1 - windowFrac, 1.0] (top cosmos)
    // At panDown = 1.0 -> show [0.0, windowFrac] (bottom sunflowers & Van Gogh!)
    float maxTravel = max(0.0, 1.0 - windowFrac);
    float vBottom = (1.0 - panDown) * maxTravel;
    float v = vBottom + uv.y * windowFrac + uPointer.y * 0.004;

    return vec2(clamp(u, 0.001, 0.999), clamp(v, 0.001, 0.999));
  }

  void main() {
    vec2 uv = tallScrollUv(vUv, uResolution, uImageSize, uScrollPan);
    // Register the extension to the upper bouquet. One continuous coordinate
    // system for both paintings, measured downwards from the top of the study.
    float aspect = uImageSize.y/uImageSize.x;
    float join = 817.0/uImageSize.x;
    vec2 study = vec2(uv.x, (1.-uv.y)*aspect-join);
    if (uView.w>0.) {
      vec2 offset = vec2(vUv.x-.5, (.5-vUv.y)*uResolution.y/uResolution.x);
      study = mix(study,uView.xy+offset/uView.z,uView.w);
      uv = vec2(study.x,1.-(study.y+join)/aspect);
    }
    float seam = .052+.028*fbm(study*vec2(25.,45.));
    float extended = smoothstep(seam-.036, seam+.036, study.y);
    vec3 impastoCol = mix(night(uv, study+vec2(0.,join)),
      texture2D(uStudy, vec2(study.x,1.-study.y)).rgb, extended);
    float sunflowerMask = texture2D(uMaskTex, uv).r * smoothstep(-.016,.05,uv.y);

    // 1. Crisp 32-deg rotated publication halftone screen locked cleanly to the tall painting coordinates
    // (Locking halftone grid to painting UV space means the dots move WITH the sunflowers as you scroll!)
    float dotPitch = 6.2;
    float angle = 0.5585;
    mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
    vec2 paintPx = uv * uImageSize;
    vec2 rotCoord = rot * paintPx;
    vec2 cellId = floor(rotCoord / dotPitch);
    vec2 cellUv = fract(rotCoord / dotPitch) - 0.5;

    float lum = dot(impastoCol, vec3(0.299, 0.587, 0.114));
    float contrastLum = clamp((lum - 0.46) * 1.48 + 0.54, 0.02, 0.98);

    float cellSeed = hash21(cellId);
    vec2 atomOffset = vec2(
      sin(cellSeed * 6.2831 + 1.1),
      cos(cellSeed * 6.2831 + 2.4)
    ) * (uAtomize * 0.38);
    float dist = length(cellUv + atomOffset);

    float inkRadius = sqrt(1.0 - contrastLum) * 0.64;
    float aa = 0.22;
    float inkMask = 1.0 - smoothstep(inkRadius - aa, inkRadius + aa, dist);

    vec3 paperWhite = vec3(0.945, 0.935, 0.905);
    vec3 charcoalInk = vec3(0.075, 0.095, 0.125);
    vec3 halftoneCol = mix(paperWhite, charcoalInk, inkMask);

    // 2. Sculpted organic palette-knife impasto scrape frontier across the lower-half Sunflower bouquet!
    // In tall 1496px UV space, the sunflowers live inside uv.y in [0.0, 0.465] (bottom half of tall canvas!)
    float noiseBroad = fbm(uv * vec2(8.0, 14.0)) * 0.068;
    float noiseFine = fbm(uv * vec2(26.0, 44.0) + 4.2) * 0.024;
    float diagonalSlope = (uv.x - 0.30) * 0.095;

    float scrapeFront = mix(-0.04, 0.52, uScrape);
    float signedDist = (uv.y - diagonalSlope + noiseBroad + noiseFine) - scrapeFront;

    float revealImpasto = 1.0 - smoothstep(-0.011, 0.013, signedDist);

    float activeEdge = smoothstep(0.02, 0.12, uScrape) * (1.0 - smoothstep(0.92, 0.99, uScrape));
    float edgeBand = exp(-pow(signedDist / 0.013, 2.0)) * activeEdge;
    float darkCrease = exp(-pow((signedDist - 0.009) / 0.008, 2.0)) * activeEdge;

    // A passing brush opens a small, ragged window into the colour layer.
    // Each sample has its own age so a stroke tapers behind the hand.
    float touch = 0.;
    if (uBrush[0].z>0.) {
      for (int j=0; j<7; j++) {
        vec2 d = (vUv-uBrush[j].xy)*uResolution/min(uResolution.x,uResolution.y);
        float r = length(vec2(d.x+.32*d.y,d.y*1.27));
        float radius = .10*uBrush[j].z+.45*noiseFine+.26*noiseBroad;
        touch = max(touch,uBrush[j].z*(1.-smoothstep(radius*.46,radius,r)));
      }
      revealImpasto = max(revealImpasto,touch);
      edgeBand *= 1.-touch;
      darkCrease *= 1.-touch;
    }
    vec3 flowerFinal = mix(halftoneCol, impastoCol, revealImpasto);
    flowerFinal += vec3(0.24, 0.18, 0.04) * edgeBand * (0.55 + 0.45 * noiseFine * 28.0);
    flowerFinal -= vec3(0.16, 0.13, 0.08) * darkCrease;

    vec3 finalCol = mix(impastoCol, flowerFinal, sunflowerMask);

    // Estimate shallow paint relief from adjacent strokes in the original
    // image. Specular response moves across the ridges with the light.
    if (uBrush[0].z>0.) {
      vec2 delta = (uBrush[0].xy-vUv)*uResolution/min(uResolution.x,uResolution.y);
      float beam = uBrush[0].z * (1.-smoothstep(.035,.38,length(delta)));
      vec2 dx=vec2(1.35/uImageSize.x,0.), dy=vec2(0.,1.35/uImageSize.y);
      vec3 weights=vec3(.24,.62,.14);
      vec2 slope=vec2(dot(texture2D(uImpastoTex,uv-dx).rgb-texture2D(uImpastoTex,uv+dx).rgb,weights),
                      dot(texture2D(uImpastoTex,uv-dy).rgb-texture2D(uImpastoTex,uv+dy).rgb,weights));
      vec3 normal=normalize(vec3(2.7*slope,1.));
      vec3 light=normalize(vec3(delta+vec2(-.10,.12),.16));
      float relief=dot(normal,light)-light.z;
      float shine=pow(max(0.,dot(normal,normalize(light+vec3(0.,0.,1.)))),22.);
      float pigment=mix(1.,revealImpasto,sunflowerMask);
      finalCol += beam*pigment*(.23*relief+.09*shine+.022)*vec3(1.,.86,.60);
    }

    // Subtle right-side readability scrim behind the vertical timeline typography
    float rightScrim = smoothstep(0.56, 0.72, vUv.x) * 0.14;
    finalCol = mix(finalCol, vec3(0.06, 0.16, 0.34), rightScrim);

    // Rack focus from pigment to timber. The hand and the flower stay on
    // the same plane until the workshop comes into focus beneath them.
    float cover = 1.;
    if (uChange > 0.) {
      vec2 offset = (vUv-uRelief.xy)*uResolution;
      float r = length(offset)/(uRelief.z*uResolution.x);
      float outer = smoothstep(.55, 4.5, r);
      // Let the lower, shaded fingers recede before the tips of the petals.
      float hand = smoothstep(-.35,1.1,-offset.y/(uRelief.z*uResolution.x))
        * (1.-smoothstep(1.1,3.6,r));
      float drift = (fbm(study*vec2(34.,63.))-.5)*.1;
      float focusLoss = smoothstep(.25,.57,uChange);
      float blur = focusLoss*(.36+4.6*outer+2.7*hand);
      vec3 pigment = texture2D(uStudy, vec2(study.x,1.-study.y), blur).rgb;
      finalCol = mix(finalCol,pigment,focusLoss);
      float shift = uChange + .094*hand + drift;
      float blend = mix(.105,.247,outer);
      cover = 1.-smoothstep(.521-blend,.521+blend,shift);
    }
    gl_FragColor = vec4(finalCol, cover);
  }

