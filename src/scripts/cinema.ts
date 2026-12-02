import {
  AmbientLight, BoxGeometry, Color, Fog, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PointLight, Scene, WebGLRenderer, PlaneGeometry, Vector3, NoBlending,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const stageWidth = 8;
const viewingDistance = 10.8;

export function createCinema(canvas: HTMLCanvasElement, colors: { night: string; electric: string; violet: string }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene();
  renderer.setClearColor(new Color(colors.night), 1);
  scene.fog = new Fog(colors.night, 18, 43);
  const camera = new PerspectiveCamera(45, 1, 0.08, 60);
  const wall = new MeshLambertMaterial({ color: '#121427' });
  const floor = new MeshLambertMaterial({ color: '#101220' });
  const fabric = new MeshLambertMaterial({ color: '#523348' });
  const trim = new MeshLambertMaterial({ color: '#17192b' });
  const light = new MeshBasicMaterial({ color: colors.electric });
  const violet = new MeshBasicMaterial({ color: colors.violet });
  const stageEdge = new MeshBasicMaterial({ color: '#ca9070' });

  function box(width: number, height: number, depth: number, x: number, y: number, z: number, material: MeshLambertMaterial | MeshBasicMaterial) {
    const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  box(19, 0.2, 26, 0, -0.13, 12.5, floor);
  box(19, 11, 0.2, 0, 4, -0.28, wall);
  box(19, 0.2, 26, 0, 5.55, 12.5, wall);
  box(8.8, .28, 1.6, 0, .01, .55, trim);
  box(8.5, .025, .03, 0, .12, 1.36, stageEdge);

  for (const side of [-1, 1]) {
    box(.2, 8, 26, side * 8.9, 3, 12.5, wall);
    for (const z of [3, 7, 11, 15, 19]) {
      box(.08, .65, .07, side * 8.73, 2.7, z, violet);
      box(.035, .015, .35, side * 1.03, .01, z, light);
    }
  }

  const positions = [6.4, 8.4, 10.4, 12.4, 14.4, 16.4].flatMap(z => [-1, 1].flatMap(side =>
    Array.from({ length: 6 }, (_, seat) => ({ x: side * (1.5 + seat * 1.03), z })),
  ));
  const seating = new Group();
  scene.add(seating);
  const offset = new Matrix4();
  const upright = new Matrix4();
  function seatPart(geometry: RoundedBoxGeometry, material: MeshLambertMaterial, x: number, y: number, z: number, tilt = 0) {
    const part = new InstancedMesh(geometry, material, positions.length);
    upright.makeRotationX(tilt);
    positions.forEach((seat, index) => {
      offset.makeTranslation(seat.x + x, y, seat.z + z).multiply(upright);
      part.setMatrixAt(index, offset);
    });
    seating.add(part);
  }

  seatPart(new RoundedBoxGeometry(.76, 1.01, .22, 2, .085), fabric, 0, 1.14, .16, .15);
  seatPart(new RoundedBoxGeometry(.69, .15, .64, 2, .07), fabric, 0, .63, -.14);
  seatPart(new RoundedBoxGeometry(.11, .69, .63, 1, .04), trim, -.43, .44, -.05);
  seatPart(new RoundedBoxGeometry(.13, .10, .55, 2, .045), trim, .43, .82, -.07);

  scene.add(new AmbientLight('#aeb9ff', 2.35));
  const projection = new PointLight('#f5ad87', 165, 28);
  projection.position.set(0, 3.4, 2.2);
  scene.add(projection);
  const rearLight = new PointLight(colors.violet, 85, 18);
  rearLight.position.set(0, 3.8, 18);
  scene.add(rearLight);

  // A transparent, depth-writing opening lets the DOM player show through the stage.
  const aperture = new MeshBasicMaterial({
    color: 0x000000,
    opacity: 0,
    transparent: true,
    premultipliedAlpha: true,
    blending: NoBlending,
    fog: false,
  });
  const opening = new Mesh(new PlaneGeometry(stageWidth, 4.5), aperture);
  opening.position.set(0, 2.55, 0);
  scene.add(opening);
  box(9.35, .23, .56, 0, 5.03, .1, trim);
  const velvet = new MeshLambertMaterial({ color: '#882047' });
  const curtains = [-1, 1].map(side => {
    const folds = new PlaneGeometry(4.65, 4.78, 96, 8);
    const vertices = folds.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getX(i) / 4.65 + .5;
      const y = vertices.getY(i);
      const wave = Math.cos(u * Math.PI * 16 + .12 * y);
      vertices.setXYZ(i, vertices.getX(i) - side * 2.325, y + .035 * wave, .105 * wave);
    }
    folds.computeVertexNormals();
    const panel = new Mesh(folds, velvet);
    panel.position.set(side * 4.55, 2.54, .32);
    scene.add(panel);
    return panel;
  });
  const corner = new Vector3();
  let width = 1;
  let height = 1;
  return {
    resize(w: number, h: number) {
      width = w;
      height = h;
      const target = Math.min(width * (width <= 700 ? .84 : .66), height * 1.06, 900);
      camera.aspect = width / height;
      camera.fov = Math.atan(height * stageWidth / (2 * target * viewingDistance)) * 360 / Math.PI;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(1600000 / (width * height))));
      renderer.setSize(width, height, false);
      seating.scale.x = width <= 700 ? .72 : 1;
    },
    render(travel: number, open: number) {
      camera.position.set(0, 2.12 + .35 * travel, 21 - (21 - viewingDistance) * travel);
      for (const panel of curtains) panel.scale.x = 1 - .91 * open;
      renderer.render(scene, camera);
      corner.set(-4, 4.8, 0).project(camera);
      const left = (corner.x + 1) * width / 2;
      return { left, top: (1 - corner.y) * height / 2, width: width - 2 * left };
    },
    dispose() {
      scene.traverse(object => {
        if (object instanceof Mesh) object.geometry.dispose();
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const material of [wall, floor, fabric, trim, light, violet, stageEdge, velvet, aperture]) material.dispose();
      renderer.dispose();
    },
  };
}
