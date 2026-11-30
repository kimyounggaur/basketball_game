import * as THREE from 'three';
import type { Team } from '../data';
import type { Player } from './Simulation';
import { createJerseyTexture } from './textures';
import { mergeRigidParts } from './geometry';

const skinColors = ['#865237', '#593e30', '#bb8761', '#9b694b', '#694331'];
const unitSphere = new THREE.SphereGeometry(1, 12, 10);
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
const limbGeo = new THREE.CapsuleGeometry(1, 1, 3, 8);
const shoeGeo = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
const lowSphere = new THREE.SphereGeometry(1, 6, 4);
const lowCylinder = new THREE.CylinderGeometry(1, 1, 1, 6);
const lowLimb = new THREE.CapsuleGeometry(1, 1, 1, 6);
const sharedGeometry = [unitSphere, unitCylinder, limbGeo, shoeGeo, lowSphere, lowCylinder, lowLimb];

export class PlayerModel {
  group = new THREE.Group();
  body = new THREE.Group();
  arms: THREE.Group[] = [];
  forearms: THREE.Group[] = [];
  legs: THREE.Group[] = [];
  shins: THREE.Group[] = [];
  materials: THREE.Material[] = [];
  textures: THREE.Texture[] = [];
  private walk = 0;

  constructor(team: Team, player: Player, lightweight = false) {
    const female = player.league === 'north';
    const lit = (color: string, roughness: number) => lightweight ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness });
    const skin = lit(skinColors[player.slot % skinColors.length], .62);
    const jersey = lit(team.color, .89);
    const stripe = lit(team.secondary, .8);
    const white = lit('#e7e4df', .75);
    const hair = lit('#1c1715', .97);
    const shoes = lit(player.slot % 2 ? team.secondary : '#eeebe5', .53);
    this.materials.push(skin, jersey, stripe, white, hair, shoes);
    this.group.add(this.body);
    const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number], scale: [number, number, number], parent = this.body) => {
      if (lightweight && geometry === unitSphere && scale[0] < .05 && scale[1] < .07) return new THREE.Mesh();
      if (lightweight) geometry = geometry === unitSphere ? lowSphere : geometry === unitCylinder ? lowCylinder : geometry === limbGeo ? lowLimb : geometry;
      const m = new THREE.Mesh(geometry, material); m.position.set(...position); m.scale.set(...scale); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(.285, .235, .6, 12), jersey); torso.position.y = 1.3; torso.scale.z = .68; torso.castShadow = true; this.body.add(torso);
    mesh(unitSphere, skin, [0, 1.61, 0], [.285, .105, .16]);
    mesh(unitCylinder, stripe, [0, 1.015, 0], [.241, .07, .17]);
    mesh(unitCylinder, skin, [0, 1.695, 0], [.088, .15, .086]);
    mesh(unitSphere, skin, [0, 1.898, .004], [.15, .2, .15]);
    mesh(unitSphere, hair, [0, 2.005, -.021], [.151, .107, .149]);
    mesh(unitSphere, skin, [0, 1.89, .147], [.036, .053, .034]);
    mesh(unitSphere, skin, [-.15, 1.9, -.004], [.031, .052, .028]);
    mesh(unitSphere, skin, [.15, 1.9, -.004], [.031, .052, .028]);
    for (const side of [-1, 1]) {
      mesh(unitSphere, hair, [side * .062, 1.935, .137], [.019, .009, .008]);
      mesh(unitSphere, white, [side * .061, 1.919, .141], [.018, .009, .007]);
      mesh(unitSphere, hair, [side * .060, 1.92, .148], [.007, .008, .004]);
    }
    if (player.slot === 0 && !female) mesh(unitSphere, hair, [0, 1.784, .067], [.113, .075, .093]);
    if (female) {
      mesh(unitSphere, hair, [0, 1.91, -.156], [.107, .12, .085]);
      const pony = mesh(limbGeo, hair, [0, 1.67, -.191], [.054, .22, .05]); pony.rotation.x = -.2;
    }
    if (player.slot % 3 === 0) mesh(unitCylinder, stripe, [0, 1.99, .004], [.153, .044, .151]);
    for (const back of [false, true]) {
      const texture = createJerseyTexture(team, player.name, player.number, back); this.textures.push(texture);
      const material = lightweight ? new THREE.MeshLambertMaterial({ map: texture, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: .9, depthWrite: false }); this.materials.push(material);
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(.40, .45), material);
      patch.position.set(0, 1.325, back ? -.194 : .194); if (back) patch.rotation.y = Math.PI; this.body.add(patch);
    }
    [-1, 1].forEach((side, i) => {
      const arm = new THREE.Group(); arm.position.set(side * .285, 1.575, 0); this.body.add(arm); this.arms.push(arm);
      mesh(unitSphere, skin, [side * .018, -.01, 0], [.092, .117, .092], arm);
      mesh(limbGeo, skin, [side * .025, -.175, 0], [.077, .12, .077], arm);
      const forearm = new THREE.Group(); forearm.position.set(side * .025, -.33, 0); arm.add(forearm); this.forearms.push(forearm);
      mesh(unitSphere, skin, [0, 0, 0], [.063, .064, .062], forearm);
      mesh(limbGeo, player.slot === 0 && i === 0 ? stripe : skin, [0, -.125, 0], [.06, .108, .06], forearm);
      mesh(unitSphere, skin, [0, -.288, .009], [.06, .075, .035], forearm);
      const leg = new THREE.Group(); leg.position.set(side * .131, .985, 0); this.body.add(leg); this.legs.push(leg);
      mesh(unitCylinder, jersey, [side * .018, -.15, 0], [.143, .34, .165], leg);
      mesh(unitCylinder, stripe, [side * .018, -.303, 0], [.145, .026, .167], leg);
      mesh(limbGeo, skin, [0, -.364, 0], [.094, .092, .09], leg);
      const shin = new THREE.Group(); shin.position.set(0, -.48, 0); leg.add(shin); this.shins.push(shin);
      mesh(unitSphere, skin, [0, 0, .01], [.076, .077, .086], shin);
      mesh(limbGeo, player.slot === 1 || female ? hair : skin, [0, -.173, -.007], [.068, .13, .066], shin);
      mesh(unitCylinder, white, [0, -.326, 0], [.067, .13, .068], shin);
      const shoe = mesh(shoeGeo, shoes, [0, -.411, .052], [.15, .1, .31], shin);
      shoe.rotation.x = -.04;
      mesh(shoeGeo, white, [0, -.458, .052], [.157, .025, .315], shin);
      mesh(shoeGeo, stripe, [side * .077, -.407, .06], [.012, .029, .12], shin);
    });
    this.group.scale.set(female ? .92 : 1, female ? .95 : 1 + player.slot * .013, female ? .94 : 1);
    if (lightweight) {
      const contactMaterial = new THREE.MeshBasicMaterial({ color: '#221b17', transparent: true, opacity: .23, depthWrite: false }); this.materials.push(contactMaterial);
      const contact = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), contactMaterial); contact.rotation.x = -Math.PI / 2; contact.position.y = .022; contact.scale.set(.8, 1.25, 1); this.group.add(contact);
    }
    if (!lightweight) mergeRigidParts(this.body);
  }

  update(player: Player, delta: number, elapsed: number, held: boolean, charging: boolean, preview: boolean) {
    const speed = Math.hypot(player.vx, player.vz);
    this.walk += delta * speed * 3.8;
    this.group.position.set(player.x, 0, player.z);
    let diff = player.rotation - this.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y += diff * Math.min(1, delta * 12);
    const run = Math.min(1, speed / 4.5);
    const jump = player.jump > 0 ? Math.sin(Math.min(1, player.jump / .75) * Math.PI) * .57 : 0;
    this.body.position.y = jump + Math.abs(Math.sin(this.walk)) * .035 * run + Math.sin(elapsed * 2.2 + player.id) * .005;
    this.body.rotation.x = speed > .7 ? .035 : 0;
    this.body.rotation.z = Math.sin(this.walk) * .025 * run;
    for (let i = 0; i < 2; i++) {
      const phase = this.walk + i * Math.PI;
      this.legs[i].rotation.x = Math.sin(phase) * .58 * run;
      this.shins[i].rotation.x = Math.max(0, -Math.sin(phase)) * .76 * run;
      this.arms[i].rotation.x = -Math.sin(phase) * .47 * run;
      this.arms[i].rotation.z = (i === 0 ? 1 : -1) * .12;
      this.forearms[i].rotation.x = -.3 - run * .3;
      if (player.shootPose > 0 || charging) {
        this.arms[i].rotation.x = -2.38; this.arms[i].rotation.z = (i === 0 ? 1 : -1) * .10;
        this.forearms[i].rotation.x = player.shootPose > .5 ? -.2 : -.72;
      } else if (held && i === 1) {
        this.arms[i].rotation.x = -.38 + Math.sin(elapsed * 14.4) * .11;
        this.arms[i].rotation.z = -.28; this.forearms[i].rotation.x = -.26 + Math.cos(elapsed * 14.4) * .17;
      } else if (!held && speed < .6 && !preview) { this.arms[i].rotation.z = (i === 0 ? 1 : -1) * .35; }
    }
  }

  dispose() {
    this.textures.forEach(t => t.dispose()); this.materials.forEach(m => m.dispose());
    this.group.traverse(obj => { if (obj instanceof THREE.Mesh && !sharedGeometry.includes(obj.geometry)) obj.geometry.dispose(); });
  }
}
