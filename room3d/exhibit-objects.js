import {
  CatmullRomCurve3, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial,
  PlaneGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from "three";

const finish = (color, roughness, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const steel = finish(0xb8c2cb, .26, .87);
const brass = finish(0xb59860, .37, .77);
const rubber = finish(0x202427, .74);
const paint = finish(0x3b5457, .42, .28);
const paper = finish(0xe7ddcb, .96);

export function addExhibitObject({ id, pedestal, box, texture }) {
  const model = new Group();
  model.position.y = 1.278;
  model.rotation.y = -.13;
  pedestal.add(model);
  const part = (w, h, d, x, y, z, material, bevel = .008) => {
    const mesh = box(w, h, d, x, y, z, material, model, bevel);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const mesh = (geometry, material, x, y, z) => {
    const obj = new Mesh(geometry, material);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    model.add(obj);
    return obj;
  };
  const cylinder = (radius, length, x, y, z, material, axis = "x") => {
    const obj = mesh(new CylinderGeometry(radius, radius, length, 28), material, x, y, z);
    if (axis === "x") obj.rotation.z = Math.PI / 2;
    if (axis === "z") obj.rotation.x = Math.PI / 2;
    return obj;
  };
  const ring = (radius, wire, x, y, z, material, axis = "x") => {
    const obj = mesh(new TorusGeometry(radius, wire, 9, 36), material, x, y, z);
    if (axis === "x") obj.rotation.y = Math.PI / 2;
    if (axis === "y") obj.rotation.x = Math.PI / 2;
    return obj;
  };
  const tube = (coords, radius, material, closed = false) =>
    mesh(new TubeGeometry(new CatmullRomCurve3(coords.map((pos) => new Vector3(...pos)), closed),
      56, radius, 12, closed), material, 0, 0, 0);
  const print = (label, detail, width, height, x, y, z, dark = true) => {
    const map = texture(512, 256, (ctx, w, h) => {
      ctx.fillStyle = dark ? "#1e3034" : "#e7ddca";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = dark ? "#cde4dd" : "#293c3e";
      ctx.font = "bold 49px sans-serif";
      ctx.fillText(label, 28, 96, w - 56);
      ctx.font = "29px sans-serif";
      ctx.fillText(detail, 28, 162, w - 56);
      ctx.fillRect(28, 205, w - 56, 4);
    });
    return mesh(new PlaneGeometry(width, height), new MeshStandardMaterial({ map, emissiveMap:map, emissiveIntensity:.36,emissive:0xfff5e9,roughness:.78 }), x, y, z);
  };

  if (id === "echo") {
    part(1.09, .057, .51, 0, .032, 0, rubber, .016);
    for (const x of [-.38, .38]) {
      part(.13, .25, .11, x, .18, -.03, paint);
      part(.20, .037, .20, x, .08, -.03, steel);
    }
    tube([[-.37,.24,0],[.31,.24,0],[.47,.29,0],[.47,.48,0],[.36,.56,0],
      [-.34,.56,0],[-.48,.48,0],[-.48,.32,0]], .033, steel, true);
    for (const x of [-.26, .26]) {
      cylinder(.062, .057, x, .56, 0, brass);
      ring(.060, .008, x + .029, .56, 0, steel);
    }
    cylinder(.086, .113, .01, .24, 0, paint);
    cylinder(.037, .105, .01, .34, 0, steel, "y");
    ring(.077, .009, .01, .397, 0, brass, "y");
    part(.142, .015, .015, .01, .397, 0, brass);
    part(.31, .155, .19, .14, .15, .153, paint, .014);
    print("EchoFlow", "FLOW LOOP · DEMONSTRATOR", .275, .115, .14, .15, .251);
  } else if (id === "acoustic") {
    part(1.14, .057, .57, 0, .033, -.025, rubber, .016);
    for (const x of [-.43, .43]) {
      part(.15, .22, .13, x, .174, -.14, paint);
      cylinder(.115, .045, x, .30, -.14, steel);
    }
    cylinder(.066, 1.02, 0, .30, -.14, steel);
    for (const x of [-.23, .23]) {
      ring(.073, .013, x, .30, -.14, rubber);
      part(.094, .065, .086, x, .385, -.13, brass);
      cylinder(.017, .034, x, .399, -.072, steel, "z");
      tube([[x,.399,-.055],[x,.352,.04],[x * .7,.15,.08],[x * .55,.115,.167]], .008, rubber);
    }
    part(.42, .14, .255, 0, .135, .125, paint, .016);
    print("AFM", "ACOUSTIC SIGNAL LOGGER", .36, .10, 0, .144, .254);
    for (const x of [-.14, .14]) cylinder(.010, .011, x, .194, .246, brass, "z");
  } else if (id === "academics") {
    part(.54, .042, .38, -.235, .028, .07, paint, .013);
    part(.51, .042, .36, -.235, .064, .071, paper);
    part(.54, .026, .38, -.235, .096, .073, paint);
    const cover = print("CHEMICAL", "ENGINEERING  /  COURSE NOTES", .46, .30, -.235, .111, .074);
    cover.rotation.x = -Math.PI / 2 + .01;
    const glass = new MeshStandardMaterial({ color: 0xc6dadb, roughness: .12, transparent: true,
      opacity: .25, depthWrite: false, envMapIntensity: 1.1 });
    const flaskProfile = [[.01,0],[.15,0],[.177,.022],[.172,.058],[.053,.31],[.046,.40],[.060,.405],[.060,.421]]
      .map(([r, y]) => new Vector2(r, y));
    mesh(new LatheGeometry(flaskProfile, 48), glass, .265, .035, -.085).castShadow = false;
    mesh(new LatheGeometry([[.005,0],[.146,0],[.163,.027],[.142,.096],[.01,.096]]
      .map(([r, y]) => new Vector2(r, y)), 40), finish(0x557c77, .22), .265, .043, -.085);
    ring(.052, .009, .265, .46, -.085, glass, "y");
    print("Lab sample", "DISPLAY PROP", .145, .067, .265, .13, .079, false);
  } else {
    part(.98, .063, .32, 0, .034, -.055, rubber, .017);
    for (const x of [-.31, .31]) part(.06, .15, .08, x, .114, -.055, paint);
    cylinder(.033, .88, 0, .197, -.055, steel);
    for (const x of [-.415, -.25, .285, .416]) ring(.034, .005, x, .197, -.055, brass);
    cylinder(.008, .50, .055, .226, -.081, steel);
    for (const x of [-.15, -.087, -.020, .05, .12, .195, .265]) {
      part(.036, .012, .057, x, .236, -.046, steel, .005);
      cylinder(.018, .012, x, .243, -.019, steel, "y");
    }
    part(.09, .022, .073, -.33, .226, -.04, steel, .009);
    cylinder(.023, .008, -.33, .239, -.036, rubber, "y");
    const stand=part(.432,.139,.011,.03,.079,.222,brass,.004);
    stand.rotation.x=-.70;
    const folio = print("ABRSM Grade 6", "FLUTE PERFORMANCE", .419, .128, .03, .084, .228, false);
    folio.rotation.x = -.70;
    for(const x of [-.135,.19])part(.018,.065,.076,x,.036,.222,rubber);
  }
}
