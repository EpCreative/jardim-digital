import * as THREE from '../vendor/three.module.js';
/** Stylized reference avatar, modelled in metres. Local forward is +Z. */
export function createAvatar(scene) {
  const root = new THREE.Group();
  root.name = 'Seu personagem';
  const rig = new THREE.Group(); root.add(rig); scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), skeletons = new Set();
  const makeMaterial = (color, roughness = .86, more = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, ...more });
    materials.add(material); return material;
  };
  const skin = makeMaterial('#ca9478', .86);
  const skinWarm = makeMaterial('#bb7f68', .9);
  const earInner = makeMaterial('#ad7463', .94);
  const lip = makeMaterial('#9f655b', .88);
  const lipLine = makeMaterial('#6d4540', .94);
  const eyeWhite = makeMaterial('#cec9b8', .62);
  const iris = makeMaterial('#4e382b', .58);
  const pupil = makeMaterial('#191917', .6);
  const brow = makeMaterial('#40312c', .97);
  const cloth = makeMaterial('#161518', .97);
  const clothEdge = makeMaterial('#232126', .99);
  const clothLight = makeMaterial('#29262b', .96);
  const sandal = makeMaterial('#382a25', .86);
  const sole = makeMaterial('#282023', .98);
  const nail = makeMaterial('#d7a098', .82);
  const hairColors = ['#35221e','#452c25','#52352b','#634235'].map(color => makeMaterial(color, .77));
  const tattooLeaf = makeMaterial('#657766', .93);
  const tattooPetal = makeMaterial('#a36162', .94);

  // The periodic pattern wraps around each leg with a chevron at the front.
  const stripeColors = [
    [0, .039, 173, 46, 44], [.16, .026, 51, 65, 110], [.28, .047, 123, 139, 118],
    [.44, .034, 56, 49, 54], [.61, .025, 120, 96, 73], [.8, .032, 60, 82, 146]
  ];
  const textureWidth = 256, textureHeight = 128;
  const texels = new Uint8Array(textureWidth * textureHeight * 4);
  for (let y = 0; y < textureHeight; y++) for (let x = 0; x < textureWidth; x++) {
    const u = x / textureWidth;
    const chevron = Math.abs((u + .25) % .5 - .25);
    const phase = (u + (y / textureHeight) * (chevron * 1.5 - .16) + 1) % 1;
    const stripe = stripeColors.find(([center, width]) =>
      Math.min(Math.abs(phase - center), 1 - Math.abs(phase - center)) < width / 2);
    const grain = ((x * 11 + y * 17) % 7) - 3;
    const pixel = (y * textureWidth + x) * 4;
    texels[pixel] = (stripe?.[2] ?? 222) + grain;
    texels[pixel+1] = (stripe?.[3] ?? 205) + grain;
    texels[pixel+2] = (stripe?.[4] ?? 178) + grain;
    texels[pixel+3] = 255;
  }
  const fabric = new THREE.DataTexture(texels, textureWidth, textureHeight);
  fabric.colorSpace = THREE.SRGBColorSpace;
  fabric.wrapS = THREE.RepeatWrapping;
  fabric.magFilter = THREE.LinearFilter;
  fabric.minFilter = THREE.LinearMipmapLinearFilter;
  fabric.generateMipmaps = true;
  fabric.needsUpdate = true;
  textures.add(fabric);
  const trousers = makeMaterial('#ffffff', .96, {map: fabric, side: THREE.DoubleSide});

  function mesh(geometry, material, parent = rig, position) {
    geometries.add(geometry);
    const result = new THREE.Mesh(geometry, material);
    result.castShadow = true; result.receiveShadow = true;
    if (position) result.position.set(...position);
    parent.add(result); return result;
  }
  function ellipsoid(parent, position, scale, material, segments = 24) {
    const result = mesh(new THREE.SphereGeometry(1, segments, 18), material, parent, position);
    result.scale.set(...scale); return result;
  }
  // Smooth, individually shaped cross-sections give clothes and anatomy their silhouettes.
  function loft(parent, rings, material, segments = 24, position = [0, 0, 0]) {
    const vertices = [], indices = [], uvs = [];
    rings.forEach(([y, rx, rz, cz = 0, cx = 0], i) => {
      for (let j = 0; j <= segments; j++) {
        const a = j / segments * Math.PI * 2;
        vertices.push(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz);
        uvs.push(j / segments, i / (rings.length - 1));
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < segments; j++) {
      const a = i * (segments + 1) + j, b = a + 1, d = a + segments + 1, c = d + 1;
      indices.push(a, d, b, b, d, c);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    return mesh(geometry, material, parent, position);
  }
  function tube(parent, points, radius, material, segments = 20) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), material, parent);
  }
  function joint(parent, position, name) {
    const group = new THREE.Group(); group.position.set(...position); group.name = name;
    parent.add(group); return group;
  }
  function seam(parent, points, radius = .0021, material = clothLight) { return tube(parent, points, radius, material, 18); }
  function softCloth(parent,rings,material,segments=32) {
    const smooth=[];
    const interpolate=(p0,p1,p2,p3,t)=>.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<4;k++) {
      const t=k/4,a=rings[Math.max(0,i-1)],b=rings[i],c=rings[i+1],d=rings[Math.min(rings.length-1,i+2)];
      const ring=[THREE.MathUtils.lerp(b[0],c[0],t)];
      for(let n=1;n<5;n++)ring.push(interpolate(a[n]||0,b[n]||0,c[n]||0,d[n]||0,t));
      ring[1]=Math.max(.001,ring[1]);ring[2]=Math.max(.001,ring[2]);smooth.push(ring);
    }
    smooth.push(rings[rings.length-1]);return loft(parent,smooth,material,segments);
  }
  // Longitudinal sections form a fitted heel, narrower arch and rounded toe box.
  function sneakerSurface(parent,sections,material,roundness=.75) {
    const positions=[],indices=[],uvs=[],sides=32;
    sections.forEach(([z,width,bottom,top],i)=>{
      const center=(bottom+top)/2,height=(top-bottom)/2;
      for(let j=0;j<=sides;j++) {
        const a=j/sides*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
        positions.push(Math.sign(c)*Math.pow(Math.abs(c),roundness)*width,center+Math.sign(s)*Math.pow(Math.abs(s),roundness)*height,z);
        uvs.push(j/sides,i/(sections.length-1));
      }
    });
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<sides;j++){
      const a=i*(sides+1)+j,b=a+1,c=a+sides+1,d=c+1;indices.push(a,b,c,b,d,c);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    return mesh(geometry,material,parent);
  }
  function fingerSegment(parent,length,width) {
    return softCloth(parent,[[-length,.001,.001],[-length*.85,width*.62,width*.57],[-length*.53,width*.88,width*.76],[-length*.16,width,width*.88],[.004,width*.85,width*.82]],skin,16);
  }

  // Fitted crop top, high collar and exposed waist.
  softCloth(rig, [[.985,.153,.092],[1.065,.123,.082],[1.13,.122,.084],[1.192,.144,.103,.007]], skin);
  ellipsoid(rig, [0,1.097,.082], [.009,.011,.003], skinWarm, 12);
  softCloth(rig, [[1.151,.127,.09,.004],[1.187,.143,.105,.012],[1.235,.164,.122,.027],
    [1.302,.176,.113,.018],[1.372,.178,.084],[1.419,.151,.056],[1.45,.061,.044]], cloth, 38);
  softCloth(rig, [[1.148,.127,.091,.004],[1.157,.13,.094,.005],[1.17,.135,.099,.008]], clothEdge);
  softCloth(rig, [[1.424,.059,.044],[1.455,.053,.042],[1.491,.049,.04],[1.504,.046,.039]], cloth);
  softCloth(rig, [[1.48,.043,.037],[1.505,.041,.036],[1.528,.051,.044]], skin);
  softCloth(rig, [[.886,.177,.102],[.922,.183,.108],[.968,.176,.103],[1.02,.155,.093],
    [1.063,.131,.086],[1.075,.129,.085]], trousers, 40);

  function skinTrouserLeg(hip, knee) {
    // Use one continuous cloth surface so the stripe pattern bends with the knee.
    const surface = softCloth(hip, [[-.805,.118,.105],[-.767,.118,.104],[-.65,.109,.096],
      [-.51,.101,.095],[-.423,.097,.093],[-.33,.098,.094],[-.23,.101,.097],
      [-.11,.098,.094],[-.065,.093,.092],[-.02,.071,.065],[.045,.057,.051]], trousers, 32);
    const geometry = surface.geometry;
    hip.remove(surface);
    const position = geometry.attributes.position;
    const indices = new Uint16Array(position.count * 4);
    const weights = new Float32Array(position.count * 4);
    for (let i = 0; i < position.count; i++) {
      const kneeWeight = 1 - THREE.MathUtils.smoothstep(position.getY(i), -.51, -.34);
      indices[i*4+1] = 1;
      weights[i*4] = 1 - kneeWeight;
      weights[i*4+1] = kneeWeight;
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const leg = new THREE.SkinnedMesh(geometry, trousers);
    leg.name = 'Perna da calça listrada';
    leg.castShadow = true;
    leg.receiveShadow = true;
    leg.frustumCulled = false;
    hip.add(leg);
    leg.updateWorldMatrix(true, false);
    knee.updateWorldMatrix(true, false);
    const skeleton = new THREE.Skeleton([hip, knee]);
    skeletons.add(skeleton);
    leg.bind(skeleton, leg.matrixWorld);
  }

  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const hip = joint(rig, [side*.097,.936,0], side < 0 ? 'Perna esquerda' : 'Perna direita');
    const knee = joint(hip, [0,-.423,0], 'Joelho');
    skinTrouserLeg(hip, knee);
    const foot = joint(knee,[0,-.406,0],'Sandália');
    sneakerSurface(foot,[[-.069,.012,-.091,-.08],[-.055,.043,-.093,-.074],
      [.04,.048,-.093,-.073],[.119,.061,-.093,-.074],[.175,.053,-.092,-.073],[.209,.01,-.085,-.077]],sole,.65);
    ellipsoid(foot,[0,-.049,.055],[.048,.032,.106],skin);
    for(let i=0;i<5;i++) {
      const x = side * (-.036+i*.018);
      ellipsoid(foot,[x,-.058,.181-i*.006],[.012-i*.001,.013,.021-i*.0016],skin,16);
    }
    tube(foot,[[-.049,-.073,.124],[-.036,-.033,.13],[0,-.022,.135],[.036,-.035,.133],[.051,-.072,.124]],.007,sandal,20);
    tube(foot,[[-.037,-.072,-.027],[-.036,-.023,-.031],[0,-.013,-.047],[.037,-.024,-.031],[.038,-.07,-.027]],.005,sandal,14);
    legs.push({hip,knee,foot,side});

    const shoulder = joint(rig,[side*.159,1.4,0],side<0?'Braço esquerdo':'Braço direito');
    softCloth(shoulder,[[-.29,.034,.035],[-.24,.036,.04],[-.15,.043,.044],[-.083,.049,.049],
      [-.016,.05,.049],[.029,.025,.03],[.037,.003,.004]],skin);
    softCloth(shoulder,[[-.117,.05,.051],[-.083,.054,.055],[-.03,.056,.054],[.015,.046,.048],
      [.036,.029,.031],[.043,.003,.005]],cloth);
    const elbow = joint(shoulder,[0,-.266,0],'Cotovelo');
    softCloth(elbow,[[-.247,.022,.025],[-.195,.027,.029],[-.118,.031,.034],
      [-.055,.036,.039],[0,.035,.037],[.027,.033,.036]],skin);
    if (side < 0) {
      const stem = [[-.015,-.206,.023],[.005,-.17,.031],[-.01,-.133,.034],[.01,-.102,.036],[-.002,-.066,.039]];
      tube(elbow,stem,.0017,tattooLeaf,16);
      for(const [x,y,z] of stem.slice(1,-1)) {
        ellipsoid(elbow,[x+.009,y-.011,z],[.009,.005,.0025],tattooLeaf,12).rotation.z=.45;
        ellipsoid(elbow,[x-.008,y+.01,z],[.008,.004,.0025],tattooLeaf,12).rotation.z=-.55;
        for(let i=0;i<5;i++) {
          const angle = i * Math.PI * 2 / 5;
          ellipsoid(elbow,[x+Math.cos(angle)*.005,y+Math.sin(angle)*.006,z+.0015],
            [.004,.004,.0017],tattooPetal,12);
        }
      }
    }
    const hand = joint(elbow,[0,-.25,.002],'Mão');
    hand.scale.setScalar(.83);
    softCloth(hand,[[-.069,.022,.011,.001],[-.056,.033,.014,.002],[-.029,.034,.016,.001],
      [-.006,.027,.019],[.024,.024,.022]],skin,28);
    const digits=[];
    const fingers=[{x:-side*.024,length:.071,width:.0081},{x:-side*.008,length:.081,width:.0087},{x:side*.009,length:.077,width:.0082},{x:side*.024,length:.062,width:.0069}];
    fingers.forEach((finger,index)=>{
      const proximal=joint(hand,[finger.x,-.054+(index===3?.004:0),.002],'Dedo');
      proximal.rotation.z=side*(index-1.3)*.025;
      const firstLength=finger.length*.45,secondLength=finger.length*.30,lastLength=finger.length*.25;
      fingerSegment(proximal,firstLength,finger.width);
      const middle=joint(proximal,[0,-firstLength+.003,0],'Falange média');fingerSegment(middle,secondLength,finger.width*.87);
      const distal=joint(middle,[0,-secondLength+.002,0],'Falange distal');fingerSegment(distal,lastLength,finger.width*.73);
      ellipsoid(distal,[0,-lastLength+.008,finger.width*.69],[finger.width*.52,.0065,.0011],nail,14);
      seam(middle,[[-finger.width*.55,-.001,finger.width*.8],[0,.001,finger.width*.88],[finger.width*.55,-.001,finger.width*.8]],.0005,skinWarm);
      digits.push({proximal,middle,distal,rest:.10+index*.035});
    });
    const thumb=joint(hand,[-side*.031,-.012,.002],'Polegar');thumb.rotation.z=-side*.55;thumb.rotation.x=-.19;
    fingerSegment(thumb,.037,.012);
    const thumbTip=joint(thumb,[0,-.031,0],'Ponta do polegar');thumbTip.rotation.x=.22;fingerSegment(thumbTip,.03,.0101);
    ellipsoid(thumbTip,[0,-.021,.0087],[.0065,.008,.0012],nail,14);
    arms.push({shoulder,elbow,hand,side,digits});
  }

  const head = joint(rig,[0,1.616,.002],'Rosto');
  head.scale.setScalar(.85);
  // A narrow adult jaw, cheekbones, rounded cranium and a distinct chin.
  const headRings = [[-.15,.018,.029,.027],[-.14,.04,.063,.019],[-.124,.056,.078,.009],[-.103,.073,.087,.003],[-.076,.086,.0915,.0005],[-.04,.098,.096,-.005],[0,.104,.101,-.005],[.035,.105,.103,-.005],[.07,.104,.106,-.008],[.105,.097,.105,-.012],[.136,.07,.082,-.013],[.154,.031,.044,-.014],[.16,.001,.001,-.013]];
  loft(head,headRings,skin,48);
  // Broad, shallow planes soften the cheeks without the detached sphere appearance.
  for (const side of [-1,1]) ellipsoid(head,[side*.064,-.041,.065],[.029,.041,.028],skin);
  [-1,1].forEach(side=>{
    const ear=joint(head,[side*.107,-.011,-.008],'Orelha'); ear.rotation.z=-side*.13;
    ellipsoid(ear,[0,0,0],[.022,.043,.018],skin);
    ellipsoid(ear,[side*.004,.003,.011],[.011,.027,.005],earInner);
    tube(ear,[[side*.011,-.023,.009],[side*.017,.005,.01],[side*.011,.027,.01],[side*.002,.031,.012]],.0033,skin,14);
    ellipsoid(ear,[-side*.005,-.005,.015],[.007,.01,.004],skin);
  });
  // Almond eye openings; the iris is partly covered by eyelids.
  for(const side of [-1,1]) {
    const x=side*.043, y=.014;
    ellipsoid(head,[x,y,.092],[.029,.0105,.008],skinWarm);
    ellipsoid(head,[x,y,.096],[.026,.0082,.0055],eyeWhite);
    ellipsoid(head,[x-side*.002,y,.101],[.0078,.008,.0024],iris,20);
    ellipsoid(head,[x-side*.002,y,.103],[.0038,.0055,.0012],pupil,16);
    ellipsoid(head,[x-side*.002-.0015,y+.0025,.1043],[.00135,.0015,.0005],eyeWhite,10);
    tube(head,[[x-.026,y-.001,.097],[x-.013,y+.0074,.100],[x+.002,y+.009,.101],[x+.018,y+.005,.099],[x+.026,y-.001,.096]],.0023,brow,20);
    tube(head,[[x-.026,y-.001,.097],[x-.012,y-.006,.1],[x+.011,y-.0064,.1],[x+.026,y-.001,.096]],.0024,skinWarm,20);
    // Strong dark eyebrows, with a tapered lateral end and visible direction.
    const browPoints = side < 0
      ? [[-.077,.041,.091],[-.058,.05,.099],[-.038,.052,.104],[-.018,.043,.102]]
      : [[.018,.043,.102],[.038,.052,.104],[.058,.05,.099],[.077,.041,.091]];
    tube(head,browPoints,.0052,brow,18);
    for(let h=0;h<9;h++) {
      const xx=side*(.023+h*.0055), yy=.047+Math.sin(h/8*Math.PI)*.005;
      tube(head,[[xx,yy-.003,.103-(Math.abs(xx)-.024)*.16],[xx+side*.004,yy+.005,.103-(Math.abs(xx)-.024)*.16]],.0009,brow,2);
    }
  }
  // Sculpted bridge, nasal tip and wings. The nose has depth in profile.
  loft(head,[[-.06,.007,.008,.103],[-.053,.013,.013,.116],[-.043,.015,.018,.12],[-.024,.01,.017,.114],[.002,.009,.013,.104],[.031,.009,.009,.093]],skin,24);
  ellipsoid(head,[0,-.043,.132],[.014,.011,.014],skin);
  for(const side of [-1,1]) {
    ellipsoid(head,[side*.014,-.052,.112],[.01,.007,.01],skin);
    ellipsoid(head,[side*.012,-.057,.119],[.0044,.0025,.0033],earInner,14);
    tube(head,[[side*.004,-.061,.109],[side*.005,-.07,.106]],.0015,skinWarm,8);
  }
  // Softly sculpted lips.
  tube(head,[[-.03,-.084,.091],[-.014,-.079,.103],[-.004,-.081,.107],[0,-.079,.108],[.004,-.081,.107],[.014,-.079,.103],[.03,-.084,.091]],.0038,lip,28);
  tube(head,[[-.028,-.086,.094],[-.013,-.09,.104],[0,-.091,.109],[.013,-.09,.104],[.028,-.086,.094]],.0048,lip,24);
  tube(head,[[-.026,-.085,.098],[0,-.085,.111],[.026,-.085,.098]],.00115,lipLine,24);
  // Rounded crown and tapered locks with a near-centre part.
  ellipsoid(head,[0,.07,-.045],[.112,.112,.086],hairColors[0],32);
  for (let i = 0; i < 11; i++) {
    const x = (i-5) * .023;
    const end = -.61 + Math.abs(x)*.65 + (i%3)*.04;
    softCloth(head, [[end,.002,.003,-.136,x],[end+.09,.023,.025,-.154,x+.015],
      [-.4,.027,.027,-.135,x-.01],[-.26,.032,.038,-.128,x+.008],[-.12,.028,.035,-.11,x],
      [.03,.024,.031,-.085,x*.9],[.125,.014,.014,-.057,x*.66]],hairColors[i%3],14);
  }
  for (const side of [-1,1]) for (let i=0;i<4;i++) {
    const front = side < 0;
    const end = (front ? -.53 : -.42) + i*.031;
    const offset = i*.009;
    softCloth(head, [[end,.001,.002,front?.1:-.08,side*(.178+offset)],
      [end+.079,.017,.019,front?.127:-.075,side*(.172+offset)],
      [-.27,.024,.021,front?.103:-.064,side*(.159+offset)],
      [-.16,.029,.026,front?.057:-.024,side*(.13+offset)],
      [-.03,.032,.032,.032-offset,side*(.098+offset)],
      [.072,.027,.028,.057-offset,side*(.067+offset)],
      [.137,.024,.022,.027-offset,side*(.026+offset)],
      [.173-i*.004,.003,.004,.009-offset,side*.01]],hairColors[i],18);
  }

  // Batch stationary details within each joint, retaining every moving articulation.
  // Hair strands, cloth seams and tiny features should not each cost a draw call.
  function batchStaticParts(parent) {
    [...parent.children].filter(child=>child.isGroup&&child.name!=='Cabelo personalizado').forEach(batchStaticParts);
    const batches=new Map();
    parent.children.filter(child=>child.isMesh && !child.isSkinnedMesh).forEach(part=>{
      if(!batches.has(part.material))batches.set(part.material,[]);
      batches.get(part.material).push(part);
    });
    for(const [material,parts] of batches) {
      if(parts.length<2)continue;
      const positions=[],normals=[],uvs=[],indices=[];
      let offset=0;
      for(const part of parts) {
        part.updateMatrix();
        const geometry=part.geometry.clone().applyMatrix4(part.matrix);
        const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
        for(let i=0;i<p.count;i++){
          positions.push(p.getX(i),p.getY(i),p.getZ(i));
          normals.push(n?.getX(i)||0,n?.getY(i)||0,n?.getZ(i)||0);
          uvs.push(uv?.getX(i)||0,uv?.getY(i)||0);
        }
        if(geometry.index)for(let i=0;i<geometry.index.count;i++)indices.push(geometry.index.getX(i)+offset);
        else for(let i=0;i<p.count;i++)indices.push(i+offset);
        offset+=p.count;geometry.dispose();parent.remove(part);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
      mesh(geometry,material,parent);
    }
  }
  batchStaticParts(rig);
  let stride=0, walking=0, seated=0, initialized=false;
  const damp=THREE.MathUtils.damp;
  const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function update({delta=1/60,time=0,position,facing=0,speed=0,sitting=false,visible=true}={}) {
    const dt=Math.min(Math.max(delta,0),.07);
    root.visible=visible;
    if(position) root.position.copy(position);
    if(!initialized) {root.rotation.y=facing;initialized=true;}
    else root.rotation.y+=deltaAngle(root.rotation.y,facing)*(1-Math.exp(-12*dt));
    walking=damp(walking,Math.min(Math.abs(speed)/2.8,1.2),8,dt);
    seated=damp(seated,sitting?1:0,8,dt);
    stride+=dt*(3.5+Math.min(Math.abs(speed),4)*2.45)*(walking>.025?1:0);
    const walk=walking*(1-seated), breathe=Math.sin(time*1.7);
    rig.rotation.z=Math.sin(stride)*walk*.014;
    head.rotation.x=Math.sin(time*.8)*.014*(1-walk)+seated*.035;
    head.rotation.y=Math.sin(time*.43)*.025*(1-walk);
    let supportY=Infinity;
    for(const {hip,knee,foot,side} of legs) {
      const phase=stride+(side<0?Math.PI:0), swing=Math.sin(phase);
      hip.rotation.x=-swing*walk*.47-seated*1.1;
      hip.rotation.z=side*(.015+seated*.055);
      knee.rotation.x=Math.max(0,-swing)*walk*.62+seated*1.11;
      foot.rotation.x=Math.max(0,swing)*walk*.1-Math.max(0,-swing)*walk*.13;
      const ankleY=.936-.423*Math.cos(hip.rotation.x)-.406*Math.cos(hip.rotation.x+knee.rotation.x);
      const footAngle=hip.rotation.x+knee.rotation.x+foot.rotation.x;
      const contactY=ankleY-.093*Math.cos(footAngle)+Math.min(.069*Math.sin(footAngle),-.209*Math.sin(footAngle));
      supportY=Math.min(supportY,contactY);
    }
    rig.position.y=(.014-supportY)*(1-seated)-seated*.11;
    for(const {shoulder,elbow,hand,side,digits} of arms) {
      const swing=Math.sin(stride+(side<0?Math.PI:0));
      shoulder.rotation.x=swing*walk*.34-seated*.28;
      shoulder.rotation.z=side*(.055+walk*.016+seated*.028);
      elbow.rotation.x=-.12-walk*.10-seated*.91;
      hand.rotation.x=-.055-seated*.1;
      hand.rotation.y=side*(1.05-seated*.38);
      hand.rotation.z=side*.035;
      for(const {proximal,middle,distal,rest} of digits) {
        proximal.rotation.x=rest+walk*.04+seated*.07;
        middle.rotation.x=.20+walk*.035+seated*.09;
        distal.rotation.x=.15+seated*.04;
      }
      shoulder.position.y=1.4+breathe*.002;
    }
    rig.scale.y=1+breathe*.0008*(1-walk);
  }
  update();
  return {root,update,dispose(){
    root.removeFromParent();
    skeletons.forEach(skeleton=>skeleton.dispose());
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  }};
}
