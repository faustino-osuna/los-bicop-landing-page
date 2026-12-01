import {
  AmbientLight, Color, CylinderGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, TorusGeometry, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createTurntable(canvas: HTMLCanvasElement, coverUrl: string, onCoverLoaded: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 3.5, -3.5, .1, 45);
  camera.position.set(3.2, 7.4, 8);
  camera.lookAt(0, 0, 0);

  const body = new MeshStandardMaterial({ color: '#21253b', metalness: .5, roughness: .43 });
  const metal = new MeshStandardMaterial({ color: '#b3b8d1', metalness: .65, roughness: .33 });
  const rubber = new MeshStandardMaterial({ color: '#080910', roughness: .75 });
  const vinyl = new MeshStandardMaterial({ color: '#171926', metalness: .38, roughness: .32 });
  const groove = new MeshStandardMaterial({ color: '#30354b', metalness: .4, roughness: .42 });
  const blue = new MeshBasicMaterial({ color: '#8178ff' });
  const pink = new MeshBasicMaterial({ color: '#e53278' });

  function mesh(geometry: RoundedBoxGeometry | CylinderGeometry | TorusGeometry, material: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, z: number, parent: Object3D = scene) {
    const part = new Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: MeshStandardMaterial | MeshBasicMaterial) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.11, h / 2)), mat, x, y, z);
  const cylinder = (r: number, h: number, x: number, y: number, z: number, mat: MeshStandardMaterial | MeshBasicMaterial) =>
    mesh(new CylinderGeometry(r, r, h, 64), mat, x, y, z);

  box(7.3, .42, 4.55, 0, -.08, 0, body);
  box(7.14, .16, 4.42, 0, -.34, 0, rubber);
  box(6.92, .026, .026, 0, -.17, 2.276, blue);
  box(.025, .015, 3.86, 1.68, .14, 0, rubber);

  cylinder(1.98, .21, -.98, .21, -.04, metal);
  cylinder(1.91, .055, -.98, .34, -.04, rubber);
  const record = new Group();
  record.position.set(-.98, .385, -.04);
  scene.add(record);
  mesh(new CylinderGeometry(1.83, 1.83, .035, 80), vinyl, 0, 0, 0, record);
  for (let radius = .86; radius < 1.83; radius += .052) {
    mesh(new TorusGeometry(radius, .004, 4, 80), groove, 0, .018, 0, record).rotation.x = -Math.PI / 2;
  }
  let disposed = false;
  const labelTop = new MeshBasicMaterial({ color: '#3436ff' });
  const cover = new TextureLoader().load(coverUrl, texture => {
    if (disposed) return;
    texture.colorSpace = SRGBColorSpace;
    texture.center.set(.5, .5);
    texture.rotation = Math.PI / 2;
    labelTop.color.set('#ffffff');
    labelTop.map = texture;
    labelTop.needsUpdate = true;
    onCoverLoaded();
  }, undefined, () => {
    // Keep the solid label when the cover is unavailable.
  });
  const labelDisc = new Mesh(new CylinderGeometry(.81, .81, .01, 64), [blue, labelTop, blue]);
  labelDisc.position.y = .026;
  record.add(labelDisc);
  cylinder(.055, .13, -.98, .43, -.04, metal);

  cylinder(.24, .32, 1.24, .27, -1.56, rubber);
  cylinder(.16, .09, 1.24, .44, -1.56, metal);
  const pivot = new Group();
  pivot.position.set(1.24, .52, -1.56);
  scene.add(pivot);
  const shaft = mesh(new CylinderGeometry(.044, .044, 2.18, 12), metal, 0, 0, 1.01, pivot);
  shaft.rotation.x = Math.PI / 2;
  mesh(new RoundedBoxGeometry(.19, .1, .35, 2, .04), rubber, 0, -.04, 2.13, pivot);
  mesh(new CylinderGeometry(.11, .11, .26, 20), metal, 0, 0, -.17, pivot).rotation.x = Math.PI / 2;

  for (const x of [2.04, 2.62, 3.2]) {
    cylinder(.14, .15, x, .2, -1.49, rubber);
    cylinder(.104, .022, x, .286, -1.49, metal);
    box(.035, .02, 2.02, x, .145, -.05, rubber);
    box(.28, .11, .17, x, .21, .16 + (x - 2.62) * .68, metal);
  }
  for (const z of [1.19, 1.66]) {
    for (const x of [2.02, 2.42, 2.82, 3.22]) {
      box(.31, .070, .29, x, .165, z, x < 2.5 ? blue : pink);
    }
  }
  box(.37, .1, .37, -3.18, .16, 1.74, metal);

  scene.add(new AmbientLight('#aab9ff', 1.6));
  const key = new DirectionalLight('#b8c7ff', 3.2);
  key.position.set(-4, 8, 5);
  scene.add(key);
  const rim = new DirectionalLight(new Color('#8178ff'), 2.5);
  rim.position.set(4, 2, -6);
  scene.add(rim);

  return {
    resize(width: number, height: number) {
      const halfWidth = 4.75;
      const halfHeight = halfWidth * height / width;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      renderer.setSize(width, height, false);
    },
    render(angle: number, playing: boolean) {
      record.rotation.y = angle;
      pivot.rotation.y = playing ? -.77 : -.13;
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      scene.traverse(object => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const mat of [object.material].flat()) mat.dispose();
      });
      cover.dispose();
      renderer.dispose();
    },
  };
}
