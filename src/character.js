import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';

function disposeAsset({ scenes }) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const skeletons = new Set();
  const bitmaps = new Set();
  for (const scene of scenes) {
    scene.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.skeleton) skeletons.add(node.skeleton);
      for (const material of [].concat(node.material ?? [])) materials.add(material);
    });
  }
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) bitmaps.add(texture.image);
    texture.dispose();
  }
  for (const bitmap of bitmaps) bitmap.close();
  for (const geometry of geometries) geometry.dispose();
  for (const skeleton of skeletons) skeleton.dispose();
}

export function createCharacter(scene, {
  placeholder,
  modelUrl = './assets/characters/woman-v1.glb',
  position = [0, 0, 0],
  rotation = [0, 0, 0], // Radians. Garden forward is +Z.
  height = 1.68,
  scale = 1,
  idleClip = 'Idle',
  walkClip = 'Walk',
  sitClip = 'Sit',
  animationSpeed = 1,
  shadowQuality = 'standard',
  shadowDistance = 9,
  visibleDistance = Infinity,
  onStateChange = () => {}
}) {
  const root = new THREE.Group();
  root.name = 'Personagem GLB';
  root.visible = false;
  root.position.set(...position);
  placeholder.root.visible = false;
  scene.add(root);

  let state = 'loading';
  let disposed = false;
  let asset, model, mixer, idle, walk, sit, active;
  let blinkClock = 0;
  const shadowMeshes = [];
  const blinkTargets = [];
  function setState(next, error) {
    state = next;
    onStateChange(next, error);
  }

  async function load() {
    try {
      const loaded = await new GLTFLoader().loadAsync(modelUrl);
      if (disposed || loaded.asset.extras?.jardimPlaceholder === true) {
        disposeAsset(loaded);
        if (!disposed) setState('placeholder');
        return;
      }

      asset = loaded;
      model = loaded.scene;
      const alignment = new THREE.Group();
      alignment.rotation.set(...rotation);
      alignment.add(model);
      const bounds = new THREE.Box3().setFromObject(alignment, true);
      const sourceHeight = bounds.max.y - bounds.min.y;
      if (!Number.isFinite(sourceHeight) || sourceHeight <= 0) {
        throw new Error('O GLB precisa conter geometria de corpo inteiro.');
      }
      const factor = height * scale / sourceHeight;
      alignment.scale.setScalar(factor);
      alignment.position.set(
        -(bounds.min.x + bounds.max.x) * factor / 2,
        -bounds.min.y * factor,
        -(bounds.min.z + bounds.max.z) * factor / 2
      );

      const authoredMorphs = loaded.animations.some(clip =>
        clip.tracks.some(track => track.name.includes('morphTargetInfluences')));
      model.traverse(node => {
        if (!node.isMesh) return;
        const opaque = [].concat(node.material).every(material => !material.transparent);
        if (opaque) shadowMeshes.push(node);
        node.receiveShadow = opaque && shadowQuality === 'standard';
        if (authoredMorphs) return;
        for (const [name, index] of Object.entries(node.morphTargetDictionary ?? {})) {
          if (/^(blink|eye_?blink_?(left|right|l|r))$/i.test(name)) {
            blinkTargets.push({ weights: node.morphTargetInfluences, index, base: node.morphTargetInfluences[index] });
          }
        }
      });

      if (loaded.animations.length) {
        mixer = new THREE.AnimationMixer(model);
        mixer.timeScale = animationSpeed;
        const action = name => {
          const clip = THREE.AnimationClip.findByName(loaded.animations, name);
          return clip ? mixer.clipAction(clip) : undefined;
        };
        idle = action(idleClip);
        walk = action(walkClip);
        sit = action(sitClip);
      }
      root.add(alignment);
      placeholder.dispose();
      setState('ready');
    } catch (error) {
      if (asset) disposeAsset(asset);
      asset = undefined;
      if (!disposed) setState('error', error);
    }
  }
  setState('loading');
  const ready = load();

  function update(frame) {
    if (disposed) return;
    if (state !== 'ready') {
      placeholder.update(frame);
      return;
    }
    const { position: playerPosition, facing, speed, sitting, visible, delta, cameraPosition } = frame;
    root.position.copy(playerPosition);
    root.position.x += position[0];
    root.position.y += position[1];
    root.position.z += position[2];
    if (sitting) {
      root.position.y += .12;
      // Without a seat pose, keep the neutral pose clear of the bench.
      if (!sit) root.position.z += .48;
    }
    root.rotation.y = facing;
    const distanceSquared = cameraPosition.distanceToSquared(root.position);
    root.visible = visible && distanceSquared <= visibleDistance ** 2;
    if (!root.visible) return;

    const castShadow = shadowQuality !== 'off' && distanceSquared <= shadowDistance ** 2;
    for (const mesh of shadowMeshes) mesh.castShadow = castShadow;
    const next = sitting ? (sit ?? idle) : Math.abs(speed) > .12 ? (walk ?? idle) : idle;
    if (next !== active) {
      if (next) next.reset().play();
      if (active && next) next.crossFadeFrom(active, .2, false);
      else active?.stop();
      active = next;
    }
    mixer?.update(delta);
    if (blinkTargets.length) {
      blinkClock = (blinkClock + delta * animationSpeed) % 4.8;
      const blink = blinkClock < .16 ? Math.sin(Math.PI * blinkClock / .16) * .85 : 0;
      for (const { weights, index, base } of blinkTargets) weights[index] = base + (1 - base) * blink;
    }
  }

  return {
    root,
    ready,
    get state() { return state; },
    update,
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      mixer?.stopAllAction();
      if (mixer) mixer.uncacheRoot(model);
      if (asset) disposeAsset(asset);
      else placeholder.dispose();
      root.clear();
      shadowMeshes.length = 0;
      blinkTargets.length = 0;
      setState('disposed');
    }
  };
}
