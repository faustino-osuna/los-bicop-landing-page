import {
  AmbientLight, BoxGeometry, Color, Fog, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PointLight, Scene, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const screenWidth = 8;
const screenHeight = screenWidth * 9 / 16;

export function createCinema(canvas: HTMLCanvasElement, colors: { night: string; electric: string; violet: string }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene();
  scene.background = new Color(colors.night);
  scene.fog = new Fog(colors.night, 14, 35);
  const camera = new PerspectiveCamera(45, 1, 0.08, 60);
  const wall = new MeshLambertMaterial({ color: '#121427' });
  const floor = new MeshLambertMaterial({ color: '#101220' });
  const fabric = new MeshLambertMaterial({ color: '#323953' });
  const trim = new MeshLambertMaterial({ color: '#17192b' });
  const light = new MeshBasicMaterial({ color: colors.electric });
  const violet = new MeshBasicMaterial({ color: colors.violet });
  const screen = new MeshBasicMaterial({ color: colors.night });

  function box(width: number, height: number, depth: number, x: number, y: number, z: number, material: MeshLambertMaterial | MeshBasicMaterial) {
    const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  box(19, 0.2, 26, 0, -0.13, 12.5, floor);
  box(19, 11, 0.2, 0, 4, -0.28, wall);
  box(19, 0.2, 26, 0, 5.55, 12.5, wall);
  box(screenWidth + .28, screenHeight + .28, .12, 0, 2.38, -.08, trim);
  box(screenWidth, screenHeight, .01, 0, 2.38, -.01, screen);

  for (const side of [-1, 1]) {
    box(.2, 8, 26, side * 8.9, 3, 12.5, wall);
    box(.035, .035, 13, side * 5.1, 5.4, 7, light);
    for (const z of [3, 7, 11, 15, 19]) {
      box(.08, 1.6, .07, side * 8.73, 2.7, z, violet);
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
  const projection = new PointLight('#abbaff', 165, 28);
  projection.position.set(0, 3.4, 2.2);
  scene.add(projection);
  const rearLight = new PointLight(colors.violet, 85, 18);
  rearLight.position.set(0, 3.8, 18);
  scene.add(rearLight);

  let focalLength = 1;

  return {
    resize(width: number, height: number, finalWidth: number) {
      focalLength = finalWidth * 5.6 / screenWidth;
      camera.aspect = width / height;
      camera.fov = Math.atan(height / (2 * focalLength)) * 360 / Math.PI;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25, Math.sqrt(1600000 / (width * height))));
      renderer.setSize(width, height, false);
    },
    render(progress: number, mobile: boolean) {
      // Hold the wide view longer while keeping some movement at the entrance.
      const initialScale = mobile ? .56 : .36;
      const approach = progress * (.28 + .72 * progress);
      const scale = initialScale + approach * (1 - initialScale);
      seating.scale.x = mobile ? .69 : 1;
      camera.position.set(0, 2.38, 5.6 / scale);
      renderer.render(scene, camera);
      return focalLength * screenWidth / camera.position.z;
    },
    dispose() {
      scene.traverse(object => {
        if (object instanceof Mesh) object.geometry.dispose();
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const material of [wall, floor, fabric, trim, light, violet, screen]) material.dispose();
      renderer.dispose();
    },
  };
}
