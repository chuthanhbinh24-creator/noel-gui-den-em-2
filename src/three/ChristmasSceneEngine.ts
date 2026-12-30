import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { WATCHER_LINK } from '../config/mediaLinks';
import {
  LightTheme,
  OrnamentKind,
  SceneMode,
  SnowConfig,
} from '../types/christmas';
import {
  buildGlowingCrowdParticles,
  buildSeatedWatcherParticles,
} from './crowdParticleBuilder';
import {
  createCompositeOrnament,
  createSecretGiftBox,
  createTreeTopperStar,
  createWoodenBench,
  disposeSharedOrnamentCaches,
} from './ornamentFactory';
import {
  createGardenPerimeter,
  GARDEN_FENCE,
  isPointNearFenceOrGate,
} from './gardenPerimeter';
import {
  sampleHoNgocPoints,
  sampleMerryChristmasPoints,
} from './textParticleSampler';

// Pre-allocated scratch helpers (Zero-GC render loop)
const _v3A = new THREE.Vector3();
const _cPrimary = new THREE.Color();
const _cSecondary = new THREE.Color();
const _cAccent = new THREE.Color();
const _cStar = new THREE.Color();

export type FinaleStage =
  | 'none'
  | 'crowd_appear'
  | 'tree_ascend'
  | 'firework_explode'
  | 'ho_ngoc_text'
  | 'collapse_fall'
  | 'reform_tree';

interface OrnamentInstance {
  id: string;
  kind: OrnamentKind;
  mesh: THREE.Group;
  treePos: THREE.Vector3;
  orbitAngle: number;
  orbitRadius: number;
  orbitY: number;
  phase: number;
  baseScale: number;
  currentScale: number;
  label: string;
}

interface BurstParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface SceneCallbacks {
  onSecretLetterClick: () => void;
  onWatcherClick?: () => void;
  onOrnamentClicked: (label: string) => void;
  onHoverChange?: (hoverLabel: string | null, isSecret: boolean) => void;
  onFinaleStage?: (stage: FinaleStage) => void;
}

const PARTICLE_COUNT = 7600;
const MAX_SNOW_COUNT = 3200;
const BURST_POOL_SIZE = 160;

export class ChristmasSceneEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  // Mode & morphing
  private mode: SceneMode = 'tree';
  private weightTree = 1;
  private weightOrnaments = 0;
  private weightText = 0;

  // Grand Finale choreography state
  private finaleStage: FinaleStage = 'none';
  private finaleTime = 0;
  private treeAscendY = 0;
  private ornamentFade = 1;
  private hoNgocWeight = 0;

  // Tree particle buffers
  private treePoints!: THREE.Points;
  private treeGeometry!: THREE.BufferGeometry;
  private treeMaterial!: THREE.ShaderMaterial;
  private posTree!: Float32Array;
  private posOrnaments!: Float32Array;
  private posText!: Float32Array;
  private posHoNgoc!: Float32Array;
  private posFirework!: Float32Array;
  private velFirework!: Float32Array;
  private phases!: Float32Array;

  // Crowd particles (human silhouettes surrounding the scene)
  private crowdPoints!: THREE.Points;
  private crowdMaterial!: THREE.ShaderMaterial;
  private crowdOpacity = 0;

  // Corner wooden bench & seated glowing watcher
  private watcherMaterial!: THREE.ShaderMaterial;
  private watcherLight: THREE.PointLight | null = null;
  private watcherHitMesh: THREE.Mesh | null = null;
  private watcherHitTargets: THREE.Object3D[] = [];
  private watcherHovered = false;
  private watcherHoverBoost = 0;
  private watcherRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    offset: number;
  }> = [];
  private watcherBeacon: THREE.Group | null = null;
  private watcherBeaconMat: THREE.MeshStandardMaterial | null = null;
  private watcherHintSprite: THREE.Sprite | null = null;
  private watcherSparkMat: THREE.ShaderMaterial | null = null;

  // Evergreen garden hedge perimeter & arched welcome gates
  private fenceBulbMat: THREE.MeshStandardMaterial | null = null;
  private fenceLanternMat: THREE.MeshStandardMaterial | null = null;

  // Snowfall (GPU-animated via vertex shader)
  private snowPoints!: THREE.Points;
  private snowGeometry!: THREE.BufferGeometry;
  private snowMaterial!: THREE.ShaderMaterial;
  private snowConfig: SnowConfig = { speed: 1.0, density: 0.72 };
  private snowTime = 0;

  // Sparkle burst pool
  private burstPoints!: THREE.Points;
  private burstGeometry!: THREE.BufferGeometry;
  private burstPool: BurstParticle[] = [];

  // Ornaments, Secret Gift Box & Topper
  private ornamentGroup = new THREE.Group();
  private ornaments: OrnamentInstance[] = [];
  private ornamentById = new Map<string, OrnamentInstance>();
  private secretGiftBox!: THREE.Group;
  private secretGiftHovered = false;
  private secretGiftScale = 1.0;
  private topperStar!: THREE.Group;
  private trunkGroup = new THREE.Group();

  // Lights
  private keyLight!: THREE.DirectionalLight;
  private treeCoreLight!: THREE.PointLight;
  private treeRimLight!: THREE.PointLight;
  private groundGlowMat!: THREE.MeshBasicMaterial;
  private groundTex: THREE.CanvasTexture | null = null;
  private glowTex: THREE.CanvasTexture | null = null;

  // Theme colors
  private targetPrimary = new THREE.Color('#34d399');
  private targetSecondary = new THREE.Color('#fbbf24');
  private targetAccent = new THREE.Color('#f43f5e');
  private targetStar = new THREE.Color('#fde047');

  // Interaction
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private lastHoverCheck = 0;
  private hoveredOrnament: OrnamentInstance | null = null;
  private pointerDownPos = new THREE.Vector2();
  private autoRotate = true;
  private rotateTime = 0;
  private cameraActive = false;
  private frameCounter = 0;

  // Pre-allocated camera transition targets
  private hasCamPreset = false;
  private camPresetTargetPos = new THREE.Vector3();
  private camPresetTargetLook = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    initialTheme: LightTheme,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.targetPrimary.set(initialTheme.primary);
    this.targetSecondary.set(initialTheme.secondary);
    this.targetAccent.set(initialTheme.accent);
    this.targetStar.set(initialTheme.star);

    this.initRenderer();
    this.initScene();
    this.initEnvironmentAndLights();
    this.initGround();
    this.initGardenPerimeter();
    this.initCornerBenchAndWatcher();
    this.initTreeParticles();
    this.initCrowdParticles();
    this.initSnowfall();
    this.initBurstPool();
    this.initOrnaments();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private detectSoftwareGl(): boolean {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initRenderer(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.cancelFrame();
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      if (!this.disposed) this.tick();
    });
  }

  private initScene(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050814');
    this.scene.fog = new THREE.FogExp2('#050814', 0.026);

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    this.camera.position.set(0, 3.25, 8.8);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 2.75, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 3.5;
    this.controls.maxDistance = 18.5;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
    this.controls.autoRotateSpeed = 0.55;

    this.controls.addEventListener('start', () => {
      this.hasCamPreset = false;
    });

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      // Half-resolution bloom yields the same dreamy glow with ~75% less GPU fill-rate
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(width / 2)),
          Math.max(1, Math.floor(height / 2)),
        ),
        0.74,
        0.52,
        0.56,
      );
      this.composer.addPass(this.bloomPass);
    }
  }

  private initEnvironmentAndLights(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.72);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    this.keyLight.position.set(4.5, 8.5, 5.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -5;
    this.keyLight.shadow.camera.right = 5;
    this.keyLight.shadow.camera.top = 7;
    this.keyLight.shadow.camera.bottom = -2;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.treeCoreLight = new THREE.PointLight(this.targetSecondary, 3.2, 11, 1.5);
    this.treeCoreLight.position.set(0, 2.7, 0);
    this.scene.add(this.treeCoreLight);

    this.treeRimLight = new THREE.PointLight(this.targetPrimary, 2.2, 12, 1.6);
    this.treeRimLight.position.set(-2.6, 3.8, -3.2);
    this.scene.add(this.treeRimLight);

    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = 2 + r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));
  }

  private initGround(): void {
    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 512;
    groundCanvas.height = 512;
    const ctx = groundCanvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(256, 256, 15, 256, 256, 256);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.45, '#0f172a');
    grad.addColorStop(0.85, '#070b18');
    grad.addColorStop(1, '#050814');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const d = Math.hypot(x - 256, y - 256);
      if (d < 235) {
        ctx.fillStyle = `rgba(226, 232, 240, ${0.15 + Math.random() * 0.35})`;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    const groundTex = new THREE.CanvasTexture(groundCanvas);
    groundTex.colorSpace = THREE.SRGBColorSpace;
    groundTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.groundTex = groundTex;

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.88,
        metalness: 0.05,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const gCtx = glowCanvas.getContext('2d')!;
    const gGrad = gCtx.createRadialGradient(128, 128, 8, 128, 128, 128);
    gGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    gGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
    gGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 256, 256);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    this.glowTex = glowTex;

    this.groundGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: this.targetSecondary,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      this.groundGlowMat,
    );
    glowDisc.rotation.x = -Math.PI / 2;
    glowDisc.position.y = 0.02;
    this.scene.add(glowDisc);

    // Composite tree pot & trunk
    const potMat = new THREE.MeshPhysicalMaterial({
      color: 0x7f1d1d,
      roughness: 0.32,
      metalness: 0.45,
      clearcoat: 0.6,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.88,
      roughness: 0.22,
    });
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      roughness: 0.9,
      metalness: 0.02,
    });

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.48, 24), potMat);
    pot.position.y = 0.24;
    pot.castShadow = true;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 10, 32), rimMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.48;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 16), barkMat);
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    this.trunkGroup.add(pot, potRim, trunk);
    this.scene.add(this.trunkGroup);

    // Red Gift Box tied with Gold Bow placed right under the Christmas tree pot!
    this.secretGiftBox = createSecretGiftBox();
    this.secretGiftBox.position.set(0.76, 0.0, 0.72);
    this.secretGiftBox.rotation.y = -0.45;
    this.secretGiftBox.traverse((child) => {
      child.userData.isSecretGiftBox = true;
    });
    this.scene.add(this.secretGiftBox);
  }

  private initGardenPerimeter(): void {
    const perimeter = createGardenPerimeter();
    this.fenceBulbMat = perimeter.bulbMaterial;
    this.fenceLanternMat = perimeter.lanternGlowMaterial;
    this.scene.add(perimeter.group);
  }

  private initCornerBenchAndWatcher(): void {
    const cornerBenchGroup = createWoodenBench();
    // Placed out in a quiet far corner near the snowy meadow edge, facing inward toward the tree
    cornerBenchGroup.position.set(-7.2, 0, -4.4);
    cornerBenchGroup.scale.setScalar(1.14);
    cornerBenchGroup.lookAt(0, 0, 0);

    // Subtle warm light near the bench so the wood planks & snow dusting catch warm reflections
    const benchLight = new THREE.PointLight(0xfbbf24, 1.5, 5.6, 1.45);
    benchLight.position.set(0.35, 1.55, 0.55);
    cornerBenchGroup.add(benchLight);
    this.watcherLight = benchLight;

    // Seated glowing particle silhouette sitting on the wooden bench looking at the tree
    const watcher = buildSeatedWatcherParticles();
    const watcherGeo = new THREE.BufferGeometry();
    watcherGeo.setAttribute('position', new THREE.BufferAttribute(watcher.positions, 3));
    watcherGeo.setAttribute('aRole', new THREE.BufferAttribute(watcher.roles, 1));
    watcherGeo.setAttribute('aPhase', new THREE.BufferAttribute(watcher.phases, 1));
    watcherGeo.setAttribute('aSize', new THREE.BufferAttribute(watcher.sizes, 1));

    this.watcherMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uHover: { value: 0 },
      },
      vertexShader: `
        attribute float aRole;
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uHover;
        varying float vRole;
        varying float vTwinkle;

        void main() {
          vRole = aRole;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 2.1 + aPhase);
          vec3 pos = position;
          // Gentle breathing & serene head gaze upward toward the tree
          float breath = sin(uTime * 1.4) * 0.012 * smoothstep(0.45, 1.15, pos.y);
          pos.y += breath;
          pos.z += breath * 0.45;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          float hoverScale = 1.0 + uHover * 0.26;
          gl_PointSize = (23.0 * aSize * hoverScale * vTwinkle * uPixelRatio) / max(-mvPosition.z, 1.2);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uHover;
        varying float vRole;
        varying float vTwinkle;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float core = smoothstep(0.5, 0.05, dist);
          float hot = smoothstep(0.24, 0.0, dist);

          vec3 col = vec3(1.0, 0.88, 0.58);
          if (vRole > 0.5 && vRole < 1.5) col = vec3(0.84, 0.93, 1.0);
          else if (vRole >= 1.5) col = vec3(1.0, 0.78, 0.65);

          vec3 finalCol = mix(col, vec3(1.0, 0.99, 0.94), hot * (0.65 + uHover * 0.2));
          float lift = 1.0 + uHover * 0.28;
          gl_FragColor = vec4(finalCol * lift, core * 0.92 * vTwinkle);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const watcherPoints = new THREE.Points(watcherGeo, this.watcherMaterial);
    watcherPoints.frustumCulled = false;
    cornerBenchGroup.add(watcherPoints);

    // 1) Two staggered pulsing golden ripple rings on the snow around the bench
    this.watcherRipples = [];
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rippleGeo = new THREE.RingGeometry(0.82, 0.9, 48);
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xfcd34d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
      rippleMesh.rotation.x = -Math.PI / 2;
      rippleMesh.position.set(0, 0.035, 0.06);
      cornerBenchGroup.add(rippleMesh);
      this.watcherRipples.push({ mesh: rippleMesh, mat: rippleMat, offset: rIdx * 0.5 });
    }

    // 2) Gentle stream of golden beckoning sparks spiralling upward above the figure
    const sparkCount = 16;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSeed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i * 3] = 0;
      sparkPos[i * 3 + 1] = 0;
      sparkPos[i * 3 + 2] = 0;
      sparkSeed[i] = i / sparkCount;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeed, 1));
    this.watcherSparkMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uHover: { value: 0 },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uHover;
        varying float vAlpha;

        void main() {
          float speed = 0.24 + uHover * 0.14;
          float t = fract(uTime * speed + aSeed);
          float angle = t * 6.28318 * 1.4 + aSeed * 19.0;
          float radius = 0.26 + sin(t * 3.14159) * 0.16;
          vec3 pos = vec3(
            cos(angle) * radius,
            0.52 + t * 1.38,
            0.06 + sin(angle) * radius
          );
          vAlpha = sin(t * 3.14159) * (0.58 + uHover * 0.35);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = ((16.0 + uHover * 8.0) * uPixelRatio) / max(-mvPosition.z, 1.2);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float core = smoothstep(0.5, 0.02, dist);
          gl_FragColor = vec4(vec3(1.0, 0.88, 0.45), core * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparkPoints = new THREE.Points(sparkGeo, this.watcherSparkMat);
    sparkPoints.frustumCulled = false;
    cornerBenchGroup.add(sparkPoints);

    // 3) Subtle floating golden diamond beacon + halo ring above the seated figure
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, 1.62, 0.04);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.05,
      metalness: 0.55,
      roughness: 0.2,
    });
    const beaconGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), beaconMat);
    beaconGem.scale.set(0.85, 1.3, 0.85);
    beaconGroup.add(beaconGem);

    const haloGeo = new THREE.TorusGeometry(0.16, 0.012, 8, 28);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.rotation.x = Math.PI / 2;
    beaconGroup.add(haloRing);

    cornerBenchGroup.add(beaconGroup);
    this.watcherBeacon = beaconGroup;
    this.watcherBeaconMat = beaconMat;

    // 4) Compact translucent floating prompt badge right above the beacon
    const hintSprite = this.createWatcherHintSprite();
    hintSprite.position.set(0, 2.04, 0.04);
    cornerBenchGroup.add(hintSprite);
    this.watcherHintSprite = hintSprite;

    // Invisible hit box around the seated glowing figure for reliable click & hover raycasting
    const watcherHitGeo = new THREE.BoxGeometry(0.82, 1.5, 0.82);
    const watcherHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const watcherHitMesh = new THREE.Mesh(watcherHitGeo, watcherHitMat);
    watcherHitMesh.position.set(0, 0.78, 0.08);
    cornerBenchGroup.add(watcherHitMesh);
    this.watcherHitMesh = watcherHitMesh;
    this.watcherHitTargets = [watcherHitMesh, hintSprite];

    this.scene.add(cornerBenchGroup);
  }

  private createWatcherHintSprite(): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const x = 18;
      const y = 14;
      const w = 348;
      const h = 68;
      const r = 34;

      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fillStyle = 'rgba(11, 17, 36, 0.78)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.stroke();

      // Downward pointer arrow notch toward the seated watcher
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 - 12, y + h);
      ctx.lineTo(canvas.width / 2, y + h + 15);
      ctx.lineTo(canvas.width / 2 + 12, y + h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.fill();

      ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('Bấm vào đây ✦', canvas.width / 2, y + h / 2 + 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1.56, 0.46, 1);
    return sprite;
  }

  private initTreeParticles(): void {
    this.posTree = new Float32Array(PARTICLE_COUNT * 3);
    this.posOrnaments = new Float32Array(PARTICLE_COUNT * 3);
    this.posText = new Float32Array(PARTICLE_COUNT * 3);
    this.posHoNgoc = new Float32Array(PARTICLE_COUNT * 3);
    this.posFirework = new Float32Array(PARTICLE_COUNT * 3);
    this.velFirework = new Float32Array(PARTICLE_COUNT * 3);
    const roles = new Float32Array(PARTICLE_COUNT);
    const finaleRoles = new Float32Array(PARTICLE_COUNT);
    this.phases = new Float32Array(PARTICLE_COUNT);

    const sampledText = sampleMerryChristmasPoints(PARTICLE_COUNT);
    const sampledHoNgoc = sampleHoNgocPoints(PARTICLE_COUNT);
    const currentPos = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      this.phases[i] = Math.random() * Math.PI * 2;

      const frac = i / PARTICLE_COUNT;
      let tx = 0;
      let ty = 0;
      let tz = 0;
      let role = 0;

      if (frac < 0.72) {
        const hNorm = Math.pow(Math.random(), 0.78);
        const y = 0.65 + hNorm * 4.85;
        const tierWave = 1.0 + 0.14 * Math.sin(hNorm * Math.PI * 14);
        const maxR = (1 - hNorm) * 2.02 * tierWave;
        const r = maxR * Math.pow(Math.random(), 0.42);
        const theta = Math.random() * Math.PI * 2;
        tx = Math.cos(theta) * r;
        ty = y + (Math.random() - 0.5) * 0.1;
        tz = Math.sin(theta) * r;
        role = Math.random() > 0.86 ? 2 : 0;
        sizes[i] = 0.9 + Math.random() * 1.1;
      } else if (frac < 0.9) {
        const ribbonIdx = i % 2;
        const t = Math.random();
        const y = 0.72 + t * 4.7;
        const radius = (1 - t) * 2.05 + 0.06;
        const angle = t * Math.PI * 11 + ribbonIdx * Math.PI;
        tx = Math.cos(angle) * radius + (Math.random() - 0.5) * 0.07;
        ty = y + (Math.random() - 0.5) * 0.07;
        tz = Math.sin(angle) * radius + (Math.random() - 0.5) * 0.07;
        role = 1;
        sizes[i] = 1.35 + Math.random() * 1.05;
      } else {
        const hNorm = Math.random();
        const y = 0.6 + hNorm * 5.1;
        const r = ((1 - hNorm) * 2.1 + 0.35) * (0.85 + Math.random() * 0.45);
        const theta = Math.random() * Math.PI * 2;
        tx = Math.cos(theta) * r;
        ty = y;
        tz = Math.sin(theta) * r;
        role = Math.random() > 0.5 ? 2 : 1;
        sizes[i] = 1.1 + Math.random() * 1.4;
      }

      this.posTree[i3] = tx;
      this.posTree[i3 + 1] = ty;
      this.posTree[i3 + 2] = tz;

      currentPos[i3] = tx;
      currentPos[i3 + 1] = ty;
      currentPos[i3 + 2] = tz;

      const orbitAngle = Math.random() * Math.PI * 2;
      const orbitR = 2.6 + Math.random() * 3.8;
      const swirlY = 2.8 + (Math.random() - 0.5) * 3.4 + Math.sin(orbitAngle * 2) * 0.45;
      this.posOrnaments[i3] = Math.cos(orbitAngle) * orbitR;
      this.posOrnaments[i3 + 1] = Math.max(0.45, swirlY);
      this.posOrnaments[i3 + 2] = Math.sin(orbitAngle) * orbitR;

      if (sampledText[i]) {
        this.posText[i3] = sampledText[i].x;
        this.posText[i3 + 1] = sampledText[i].y;
        this.posText[i3 + 2] = sampledText[i].z;
      } else {
        this.posText[i3] = tx;
        this.posText[i3 + 1] = ty;
        this.posText[i3 + 2] = tz;
      }

      if (sampledHoNgoc[i]) {
        this.posHoNgoc[i3] = sampledHoNgoc[i].x;
        this.posHoNgoc[i3 + 1] = sampledHoNgoc[i].y;
        this.posHoNgoc[i3 + 2] = sampledHoNgoc[i].z;
        finaleRoles[i] = sampledHoNgoc[i].role;
      } else {
        this.posHoNgoc[i3] = tx;
        this.posHoNgoc[i3 + 1] = ty;
        this.posHoNgoc[i3 + 2] = tz;
        finaleRoles[i] = role;
      }

      roles[i] = role;
    }

    this.treeGeometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    this.treeGeometry.setAttribute('position', posAttr);
    this.treeGeometry.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
    this.treeGeometry.setAttribute('aFinaleRole', new THREE.BufferAttribute(finaleRoles, 1));
    this.treeGeometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phases, 1));
    this.treeGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.treeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColorPrimary: { value: this.targetPrimary.clone() },
        uColorSecondary: { value: this.targetSecondary.clone() },
        uColorAccent: { value: this.targetAccent.clone() },
        uTextWeight: { value: 0 },
        uHoNgocWeight: { value: 0 },
      },
      vertexShader: `
        attribute float aRole;
        attribute float aFinaleRole;
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uHoNgocWeight;
        varying float vRole;
        varying float vFinaleRole;
        varying float vTwinkle;

        void main() {
          vRole = aRole;
          vFinaleRole = aFinaleRole;
          vTwinkle = 0.58 + 0.42 * sin(uTime * 2.6 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float textScaleSize = mix(1.0, 0.78, uHoNgocWeight);
          gl_PointSize = (28.0 * aSize * textScaleSize * vTwinkle * uPixelRatio) / max(-mvPosition.z, 1.2);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorPrimary;
        uniform vec3 uColorSecondary;
        uniform vec3 uColorAccent;
        uniform float uTextWeight;
        uniform float uHoNgocWeight;
        varying float vRole;
        varying float vFinaleRole;
        varying float vTwinkle;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;

          float core = smoothstep(0.5, 0.04, dist);
          float hot = smoothstep(0.22, 0.0, dist);

          vec3 col = uColorPrimary;
          if (vRole > 0.5 && vRole < 1.5) col = uColorSecondary;
          else if (vRole >= 1.5) col = uColorAccent;

          // Balanced warm golden-rose palette for "Giáng sinh vui vẻ / Hổ Ngốc"
          vec3 finaleCol = vec3(0.95, 0.76, 0.34);
          if (vFinaleRole >= 1.5) finaleCol = vec3(0.96, 0.38, 0.50);
          else if (vFinaleRole < 0.5) finaleCol = vec3(0.90, 0.87, 0.80);

          col = mix(col, finaleCol, uHoNgocWeight);

          float hotBlend = mix(0.55 + uTextWeight * 0.28, 0.26, uHoNgocWeight);
          vec3 finalCol = mix(col, vec3(1.0, 0.96, 0.88), hot * hotBlend);
          float brightness = mix(0.92 + hot * 0.65, 0.68 + hot * 0.30, uHoNgocWeight);
          float alpha = core * (0.78 + 0.22 * vTwinkle) * mix(1.0, 0.72, uHoNgocWeight);
          gl_FragColor = vec4(finalCol * brightness, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treePoints = new THREE.Points(this.treeGeometry, this.treeMaterial);
    this.treePoints.frustumCulled = false;
    this.scene.add(this.treePoints);
  }

  private initCrowdParticles(): void {
    const crowd = buildGlowingCrowdParticles();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(crowd.positions, 3));
    geo.setAttribute('aRole', new THREE.BufferAttribute(crowd.roles, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(crowd.phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(crowd.sizes, 1));

    this.crowdMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uOpacity: { value: 0 },
      },
      vertexShader: `
        attribute float aRole;
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uOpacity;
        varying float vRole;
        varying float vTwinkle;

        void main() {
          vRole = aRole;
          vTwinkle = 0.68 + 0.32 * sin(uTime * 2.2 + aPhase);
          vec3 pos = position;
          // Gentle swaying & rising shimmer as they appear
          pos.x += sin(uTime * 1.3 + aPhase) * 0.025;
          pos.y *= mix(0.15, 1.0, smoothstep(0.0, 0.85, uOpacity));
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = (21.0 * aSize * vTwinkle * uPixelRatio) / max(-mvPosition.z, 1.2);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vRole;
        varying float vTwinkle;

        void main() {
          if (uOpacity <= 0.01) discard;
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;

          float core = smoothstep(0.5, 0.06, dist);
          float hot = smoothstep(0.24, 0.0, dist);

          vec3 col = vec3(1.0, 0.86, 0.52); // warm gold
          if (vRole > 0.5 && vRole < 1.5) col = vec3(0.68, 0.88, 1.0); // soft winter blue
          else if (vRole >= 1.5) col = vec3(1.0, 0.68, 0.78); // soft rose

          vec3 finalCol = mix(col, vec3(1.0, 0.98, 0.92), hot * 0.6);
          gl_FragColor = vec4(finalCol, core * uOpacity * vTwinkle);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.crowdPoints = new THREE.Points(geo, this.crowdMaterial);
    this.crowdPoints.frustumCulled = false;
    this.crowdPoints.visible = false;
    this.scene.add(this.crowdPoints);
  }

  private initSnowfall(): void {
    const snowPositions = new Float32Array(MAX_SNOW_COUNT * 3);
    const snowSeeds = new Float32Array(MAX_SNOW_COUNT * 3);

    for (let i = 0; i < MAX_SNOW_COUNT; i++) {
      const i3 = i * 3;
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 14.5;
      snowPositions[i3] = Math.cos(angle) * radius;
      snowPositions[i3 + 1] = Math.random() * 13.0;
      snowPositions[i3 + 2] = Math.sin(angle) * radius;

      snowSeeds[i3] = 0.65 + Math.random() * 0.85;
      snowSeeds[i3 + 1] = Math.random() * Math.PI * 2;
      snowSeeds[i3 + 2] = 0.55 + Math.random() * 1.15;
    }

    this.snowGeometry = new THREE.BufferGeometry();
    this.snowGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(snowPositions, 3),
    );
    this.snowGeometry.setAttribute(
      'aSeed',
      new THREE.BufferAttribute(snowSeeds, 3),
    );

    this.snowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSnowTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uSnowTime;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 pos = position;
          float fallRate = aSeed.x * 1.45;
          pos.y = mod(position.y - uSnowTime * fallRate, 13.0);
          pos.x += sin(uSnowTime * 0.85 + aSeed.y) * 0.55;
          pos.z += cos(uSnowTime * 0.72 + aSeed.y) * 0.45;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          float depthFade = smoothstep(-24.0, -3.0, mvPosition.z);
          float groundFade = smoothstep(0.0, 0.9, pos.y);
          vAlpha = depthFade * groundFade * 0.82;
          gl_PointSize = (24.0 * aSeed.z * uPixelRatio) / max(-mvPosition.z, 1.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float angle = atan(uv.y, uv.x);
          float crystal = 0.85 + 0.15 * cos(angle * 6.0);
          float soft = smoothstep(0.5, 0.06, d / crystal);
          gl_FragColor = vec4(0.92, 0.96, 1.0, soft * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.snowPoints = new THREE.Points(this.snowGeometry, this.snowMaterial);
    this.snowPoints.frustumCulled = false;
    this.updateSnowDrawRange();
    this.scene.add(this.snowPoints);
  }

  private initBurstPool(): void {
    const positions = new Float32Array(BURST_POOL_SIZE * 3);
    for (let i = 0; i < BURST_POOL_SIZE; i++) {
      this.burstPool.push({
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
      positions[i * 3 + 1] = -100;
    }

    this.burstGeometry = new THREE.BufferGeometry();
    const burstPosAttr = new THREE.BufferAttribute(positions, 3);
    burstPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.burstGeometry.setAttribute('position', burstPosAttr);
    const mat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.18,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(this.burstGeometry, mat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);
  }

  private spawnSparkleBurst(center: THREE.Vector3, count = 26, speedMult = 1): void {
    let spawned = 0;
    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.life <= 0) {
        p.pos.copy(center);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const spd = (0.9 + Math.random() * 2.2) * speedMult;
        p.vel.set(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 0.6,
          Math.sin(phi) * Math.sin(theta) * spd,
        );
        p.maxLife = 0.75 + Math.random() * 0.65;
        p.life = p.maxLife;
        spawned++;
      }
    }
  }

  private initOrnaments(): void {
    this.topperStar = createTreeTopperStar();
    this.topperStar.position.set(0, 5.75, 0);
    this.scene.add(this.topperStar);
    this.scene.add(this.ornamentGroup);

    const curatedSpecs: {
      kind: OrnamentKind;
      hNorm: number;
      angle: number;
      tint?: string;
      label: string;
    }[] = [
      { kind: 'bauble', hNorm: 0.14, angle: 0.2, tint: '#e11d48', label: 'Quả châu Đỏ Nhung' },
      { kind: 'gift', hNorm: 0.18, angle: 1.5, tint: '#059669', label: 'Hộp quà Ngọc Lục Bảo' },
      { kind: 'bell', hNorm: 0.22, angle: 2.8, tint: '#fbbf24', label: 'Chuông Vàng Giáng Sinh' },
      { kind: 'candy', hNorm: 0.25, angle: 4.1, label: 'Kẹo gậy Bắc Cực' },
      { kind: 'bauble', hNorm: 0.29, angle: 5.3, tint: '#2563eb', label: 'Quả châu Xanh Đêm' },
      { kind: 'snowflake', hNorm: 0.34, angle: 0.9, tint: '#7dd3fc', label: 'Bông tuyết Pha Lê' },
      { kind: 'star', hNorm: 0.38, angle: 2.1, tint: '#fde047', label: 'Ngôi sao Hộ Mệnh' },
      { kind: 'bauble', hNorm: 0.42, angle: 3.4, tint: '#f59e0b', label: 'Quả châu Hổ Phách' },
      { kind: 'gift', hNorm: 0.45, angle: 4.8, tint: '#dc2626', label: 'Hộp quà Đêm Đông' },
      { kind: 'candy', hNorm: 0.49, angle: 5.9, label: 'Kẹo gậy Ngọt Ngào' },
      { kind: 'bell', hNorm: 0.54, angle: 1.2, tint: '#fde68a', label: 'Chuông Ngân Vang' },
      { kind: 'bauble', hNorm: 0.58, angle: 2.6, tint: '#db2777', label: 'Quả châu Hồng Ngọc' },
      { kind: 'snowflake', hNorm: 0.62, angle: 3.9, tint: '#bae6fd', label: 'Bông tuyết Bạc' },
      { kind: 'star', hNorm: 0.66, angle: 5.1, tint: '#fbbf24', label: 'Ngôi sao May Mắn' },
      { kind: 'bauble', hNorm: 0.71, angle: 0.5, tint: '#10b981', label: 'Quả châu Phỉ Thúy' },
      { kind: 'candy', hNorm: 0.75, angle: 2.0, label: 'Kẹo gậy Giáng Sinh' },
      { kind: 'bell', hNorm: 0.79, angle: 3.7, tint: '#f59e0b', label: 'Chuông An Lành' },
      { kind: 'bauble', hNorm: 0.84, angle: 5.2, tint: '#e11d48', label: 'Quả châu Ruby' },
      { kind: 'snowflake', hNorm: 0.88, angle: 1.4, tint: '#e0f2fe', label: 'Bông tuyết Tinh Khôi' },
      { kind: 'bauble', hNorm: 0.32, angle: 6.0, tint: '#a855f7', label: 'Quả châu Thạch Anh' },
      { kind: 'gift', hNorm: 0.52, angle: 0.3, tint: '#0284c7', label: 'Hộp quà Tuyết Trắng' },
    ];

    curatedSpecs.forEach((spec, idx) => {
      const y = 0.75 + spec.hNorm * 4.45;
      const r = (1 - spec.hNorm) * 1.96 + 0.08;
      const treePos = new THREE.Vector3(
        Math.cos(spec.angle) * r,
        y,
        Math.sin(spec.angle) * r,
      );
      this.spawnOrnament(spec.kind, treePos, spec.tint, spec.label, idx);
    });
  }

  private spawnOrnament(
    kind: OrnamentKind,
    treePos: THREE.Vector3,
    tintHex: string | undefined,
    label: string,
    idxSeed: number,
  ): void {
    const mesh = createCompositeOrnament(kind, tintHex);
    const baseScale = 0.95 + (idxSeed % 3) * 0.08;
    mesh.scale.setScalar(baseScale);
    mesh.position.copy(treePos);

    const id = `orn_${idxSeed}_${Math.random().toString(36).slice(2, 6)}`;
    mesh.traverse((child) => {
      child.userData.ornamentId = id;
    });

    const orbitAngle = idxSeed * 0.58 + Math.random() * 0.4;
    const orbitRadius = 2.1 + (idxSeed % 5) * 0.62;
    const orbitY = 1.15 + ((idxSeed * 0.73) % 3.8);

    const instance: OrnamentInstance = {
      id,
      kind,
      mesh,
      treePos: treePos.clone(),
      orbitAngle,
      orbitRadius,
      orbitY,
      phase: Math.random() * Math.PI * 2,
      baseScale,
      currentScale: baseScale,
      label,
    };
    this.ornaments.push(instance);
    this.ornamentById.set(id, instance);

    this.ornamentGroup.add(mesh);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0 || document.hidden) return;
      const now = performance.now();
      if (now - this.lastHoverCheck < 45) return;
      this.lastHoverCheck = now;
      updatePointer(e.clientX, e.clientY);

      this.raycaster.setFromCamera(this.pointer, this.camera);

      if (this.secretGiftBox.visible) {
        const giftHits = this.raycaster.intersectObject(this.secretGiftBox, true);
        if (giftHits.length > 0) {
          if (!this.secretGiftHovered || this.hoveredOrnament || this.watcherHovered) {
            this.secretGiftHovered = true;
            this.watcherHovered = false;
            this.hoveredOrnament = null;
            this.callbacks.onHoverChange?.(
              'Hộp quà bí mật — Nhấp để mở thư Giáng sinh',
              true,
            );
          }
          dom.style.cursor = 'pointer';
          return;
        }
      }
      if (this.secretGiftHovered) {
        this.secretGiftHovered = false;
        this.callbacks.onHoverChange?.(null, false);
      }

      if (this.watcherHitTargets.length > 0) {
        const watcherHits = this.raycaster.intersectObjects(this.watcherHitTargets, false);
        if (watcherHits.length > 0) {
          if (!this.watcherHovered || this.hoveredOrnament) {
            this.watcherHovered = true;
            this.hoveredOrnament = null;
            this.callbacks.onHoverChange?.(WATCHER_LINK.hoverLabel, false);
          }
          dom.style.cursor = 'pointer';
          return;
        }
      }
      if (this.watcherHovered) {
        this.watcherHovered = false;
        this.callbacks.onHoverChange?.(null, false);
      }

      if (this.ornamentFade > 0.2) {
        const hits = this.raycaster.intersectObjects(this.ornamentGroup.children, true);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.ornamentId as string;
          const found = this.ornamentById.get(hitId) || null;
          if (found !== this.hoveredOrnament) {
            this.hoveredOrnament = found;
            this.callbacks.onHoverChange?.(found ? found.label : null, false);
          }
          dom.style.cursor = 'pointer';
          return;
        }
      }

      if (this.hoveredOrnament) {
        this.hoveredOrnament = null;
        this.callbacks.onHoverChange?.(null, false);
      }

      dom.style.cursor = 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerUp = (e: PointerEvent) => {
      const dragDist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y,
      );
      if (dragDist > 7) return;

      updatePointer(e.clientX, e.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);

      if (this.secretGiftBox.visible) {
        const giftHits = this.raycaster.intersectObject(this.secretGiftBox, true);
        if (giftHits.length > 0) {
          _v3A.copy(this.secretGiftBox.position);
          _v3A.y += 0.35;
          this.spawnSparkleBurst(_v3A, 34);
          this.callbacks.onSecretLetterClick();
          return;
        }
      }

      if (this.watcherHitTargets.length > 0 && this.watcherHitMesh) {
        const watcherHits = this.raycaster.intersectObjects(this.watcherHitTargets, false);
        if (watcherHits.length > 0) {
          this.watcherHitMesh.getWorldPosition(_v3A);
          this.spawnSparkleBurst(_v3A, 32);
          this.callbacks.onWatcherClick?.();
          return;
        }
      }

      if (this.ornamentFade > 0.2) {
        const ornHits = this.raycaster.intersectObjects(this.ornamentGroup.children, true);
        if (ornHits.length > 0) {
          const hitId = ornHits[0].object.userData.ornamentId as string;
          const found = this.ornamentById.get(hitId);
          if (found) {
            this.spawnSparkleBurst(found.mesh.position, 26);
            this.callbacks.onOrnamentClicked(found.label);
          }
        }
      }
    };

    const onResize = () => {
      if (this.disposed) return;
      this.applyResolution();
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  // ---- Public API ----

  private setCamTarget(px: number, py: number, pz: number, lx: number, ly: number, lz: number): void {
    this.camPresetTargetPos.set(px, py, pz);
    this.camPresetTargetLook.set(lx, ly, lz);
    this.hasCamPreset = true;
  }

  public triggerGrandFinale(): void {
    this.mode = 'tree';
    this.finaleStage = 'crowd_appear';
    this.finaleTime = 0;
    this.treeAscendY = 0;
    this.ornamentFade = 1;
    this.hoNgocWeight = 0;
    this.crowdPoints.visible = true;

    this.setCamTarget(0, 3.35, 11.4, 0, 3.25, 0);
    this.controls.autoRotate = false;
    this.callbacks.onFinaleStage?.('crowd_appear');
  }

  private prepareFireworkExplosion(): void {
    const posAttr = this.treeGeometry.getAttribute('position') as THREE.BufferAttribute;
    const curArr = posAttr.array as Float32Array;

    // Explosion origin near elevated tree center
    const cx = 0;
    const cy = 2.8 + this.treeAscendY;
    const cz = 0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const px = curArr[i3];
      const py = curArr[i3 + 1];
      const pz = curArr[i3 + 2];

      this.posFirework[i3] = px;
      this.posFirework[i3 + 1] = py;
      this.posFirework[i3 + 2] = pz;

      // Radial firework velocity + random spherical chrysanthemum burst
      let dx = px - cx;
      let dy = py - cy;
      let dz = pz - cz;
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;

      const shellSpeed = 2.4 + (i % 5) * 0.95 + Math.random() * 1.4;
      this.velFirework[i3] = (dx * 0.72 + (Math.random() - 0.5) * 0.8) * shellSpeed;
      this.velFirework[i3 + 1] = (dy * 0.72 + (Math.random() - 0.3) * 0.8) * shellSpeed + 1.1;
      this.velFirework[i3 + 2] = (dz * 0.72 + (Math.random() - 0.5) * 0.8) * shellSpeed;
    }

    _v3A.set(0, cy, 0);
    this.spawnSparkleBurst(_v3A, 95, 2.6);
  }

  private prepareCollapseFall(): void {
    const posAttr = this.treeGeometry.getAttribute('position') as THREE.BufferAttribute;
    const curArr = posAttr.array as Float32Array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      this.posFirework[i3] = curArr[i3];
      this.posFirework[i3 + 1] = curArr[i3 + 1];
      this.posFirework[i3 + 2] = curArr[i3 + 2];

      this.velFirework[i3] = (Math.random() - 0.5) * 1.1;
      this.velFirework[i3 + 1] = -0.6 - Math.random() * 1.8;
      this.velFirework[i3 + 2] = (Math.random() - 0.5) * 1.1;
    }
  }

  public setMode(newMode: SceneMode): void {
    this.finaleStage = 'none';
    this.finaleTime = 0;
    this.mode = newMode;

    if (newMode === 'merry_christmas') {
      this.setCamTarget(0, 3.05, 9.6, 0, 3.05, 0);
      this.controls.autoRotate = false;
    } else if (newMode === 'ornaments') {
      this.setCamTarget(0, 3.2, 8.6, 0, 2.75, 0);
      this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
    } else {
      this.setCamTarget(0, 3.25, 8.8, 0, 2.75, 0);
      this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
    }
  }

  public setLightTheme(theme: LightTheme): void {
    this.targetPrimary.set(theme.primary);
    this.targetSecondary.set(theme.secondary);
    this.targetAccent.set(theme.accent);
    this.targetStar.set(theme.star);
  }

  public setSnowConfig(config: SnowConfig): void {
    this.snowConfig = config;
    this.updateSnowDrawRange();
  }

  private updateSnowDrawRange(): void {
    const active = Math.max(
      120,
      Math.floor(MAX_SNOW_COUNT * THREE.MathUtils.clamp(this.snowConfig.density, 0.05, 1)),
    );
    this.snowGeometry.setDrawRange(0, active);
  }

  private applyResolution(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr =
      this.isSoftwareGl || this.cameraActive
        ? 1
        : Math.min(window.devicePixelRatio, 2);
    const bloomDiv = this.cameraActive ? 4 : 2;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(
      Math.max(1, Math.floor(w / bloomDiv)),
      Math.max(1, Math.floor(h / bloomDiv)),
    );
    this.treeMaterial.uniforms.uPixelRatio.value = pr;
    this.crowdMaterial.uniforms.uPixelRatio.value = pr;
    this.watcherMaterial.uniforms.uPixelRatio.value = pr;
    if (this.watcherSparkMat) {
      this.watcherSparkMat.uniforms.uPixelRatio.value = pr;
    }
    this.snowMaterial.uniforms.uPixelRatio.value = pr;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    if (this.mode !== 'merry_christmas' && this.finaleStage === 'none') {
      this.controls.autoRotate = !this.isSoftwareGl && enabled;
    } else if (!enabled) {
      this.controls.autoRotate = false;
    }
  }

  public setCameraActive(active: boolean): void {
    if (this.cameraActive === active) return;
    this.cameraActive = active;
    if (!this.isSoftwareGl) {
      // Static tree/bench shadows don't need per-frame shadow-map redraws while webcam runs
      this.renderer.shadowMap.autoUpdate = !active;
      if (active) {
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.applyResolution();
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private cancelFrame(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    if (!document.hidden) {
      const elapsed = this.clock.getElapsedTime();
      this.updateScene(delta, elapsed);

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(delta: number, elapsed: number): void {
    // Advance Grand Finale timeline if active
    if (this.finaleStage !== 'none') {
      this.finaleTime += delta;
      if (this.finaleStage === 'crowd_appear' && this.finaleTime >= 2.8) {
        this.finaleStage = 'tree_ascend';
        this.callbacks.onFinaleStage?.('tree_ascend');
      } else if (this.finaleStage === 'tree_ascend' && this.finaleTime >= 5.0) {
        this.finaleStage = 'firework_explode';
        this.prepareFireworkExplosion();
        this.callbacks.onFinaleStage?.('firework_explode');
      } else if (this.finaleStage === 'firework_explode' && this.finaleTime >= 7.1) {
        this.finaleStage = 'ho_ngoc_text';
        this.setCamTarget(0, 3.65, 11.2, 0, 3.65, 0);
        this.callbacks.onFinaleStage?.('ho_ngoc_text');
      } else if (this.finaleStage === 'ho_ngoc_text' && this.finaleTime >= 17.1) {
        // After ~10 seconds of text + 16 falling photos, collapse downward
        this.finaleStage = 'collapse_fall';
        this.prepareCollapseFall();
        this.callbacks.onFinaleStage?.('collapse_fall');
      } else if (this.finaleStage === 'collapse_fall' && this.finaleTime >= 18.7) {
        this.finaleStage = 'reform_tree';
        this.setCamTarget(0, 3.25, 8.8, 0, 2.75, 0);
        this.callbacks.onFinaleStage?.('reform_tree');
      } else if (this.finaleStage === 'reform_tree' && this.finaleTime >= 21.0) {
        this.finaleStage = 'none';
        this.finaleTime = 0;
        this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
        this.callbacks.onFinaleStage?.('none');
      }
    }

    // Update seated bench watcher animation & inviting visual cues
    this.watcherHoverBoost = THREE.MathUtils.damp(
      this.watcherHoverBoost,
      this.watcherHovered ? 1 : 0,
      7.0,
      delta,
    );
    const wBoost = this.watcherHoverBoost;
    if (this.watcherMaterial) {
      this.watcherMaterial.uniforms.uTime.value = elapsed;
      this.watcherMaterial.uniforms.uHover.value = wBoost;
    }
    if (this.watcherSparkMat) {
      this.watcherSparkMat.uniforms.uTime.value = elapsed;
      this.watcherSparkMat.uniforms.uHover.value = wBoost;
    }
    if (this.watcherLight) {
      this.watcherLight.intensity =
        1.5 + Math.sin(elapsed * 2.2) * 0.22 + wBoost * 0.9;
    }
    for (let i = 0; i < this.watcherRipples.length; i++) {
      const ripple = this.watcherRipples[i];
      const phase = (elapsed * (0.38 + wBoost * 0.16) + ripple.offset) % 1;
      const scale = 0.85 + phase * 0.92;
      ripple.mesh.scale.set(scale, scale, 1);
      ripple.mat.opacity =
        Math.sin(phase * Math.PI) * (0.34 + wBoost * 0.26);
    }
    if (this.watcherBeacon && this.watcherBeaconMat) {
      this.watcherBeacon.position.y = 1.62 + Math.sin(elapsed * 2.6) * 0.08;
      this.watcherBeacon.rotation.y = elapsed * (1.2 + wBoost * 1.4);
      const bScale = 1.0 + wBoost * 0.22;
      this.watcherBeacon.scale.setScalar(bScale);
      this.watcherBeaconMat.emissiveIntensity =
        0.95 + Math.sin(elapsed * 3.4) * 0.22 + wBoost * 0.45;
    }
    if (this.watcherHintSprite) {
      this.watcherHintSprite.position.y = 2.06 + Math.sin(elapsed * 2.6) * 0.07;
      const s = 1.0 + Math.sin(elapsed * 2.8) * 0.03 + wBoost * 0.11;
      this.watcherHintSprite.scale.set(1.56 * s, 0.46 * s, 1);
      (this.watcherHintSprite.material as THREE.SpriteMaterial).opacity =
        0.78 + Math.sin(elapsed * 2.2) * 0.14 + wBoost * 0.08;
    }

    // Soft subdued shimmer on garden hedge fairy bulbs & arch gate lanterns
    if (this.fenceBulbMat) {
      this.fenceBulbMat.emissiveIntensity = 0.36 + Math.sin(elapsed * 2.1) * 0.08;
    }
    if (this.fenceLanternMat) {
      this.fenceLanternMat.emissiveIntensity = 0.48 + Math.sin(elapsed * 1.6 + 0.8) * 0.08;
    }

    // Crowd visibility & opacity (fade out during collapse_fall & reform_tree)
    const showCrowd =
      this.finaleStage === 'crowd_appear' ||
      this.finaleStage === 'tree_ascend' ||
      this.finaleStage === 'firework_explode' ||
      this.finaleStage === 'ho_ngoc_text';
    const targetCrowdOpacity = showCrowd ? 1 : 0;
    this.crowdOpacity = THREE.MathUtils.damp(
      this.crowdOpacity,
      targetCrowdOpacity,
      showCrowd ? 2.6 : 2.2,
      delta,
    );
    this.crowdMaterial.uniforms.uOpacity.value = this.crowdOpacity;
    this.crowdMaterial.uniforms.uTime.value = elapsed;
    this.crowdPoints.visible = this.crowdOpacity > 0.01;

    // Tree ascend offset & ornament fade during finale
    let targetAscendY = 0;
    let targetOrnamentFade = 1;
    let targetHoNgocWeight = 0;

    if (this.finaleStage === 'tree_ascend') {
      const p = THREE.MathUtils.clamp((this.finaleTime - 2.8) / 2.2, 0, 1);
      targetAscendY = p * p * 3.8;
    } else if (this.finaleStage === 'firework_explode') {
      targetAscendY = 3.8;
      targetOrnamentFade = 0;
    } else if (this.finaleStage === 'ho_ngoc_text') {
      targetAscendY = 0;
      targetOrnamentFade = 0;
      targetHoNgocWeight = 1;
    } else if (this.finaleStage === 'collapse_fall') {
      targetAscendY = 0;
      targetOrnamentFade = 0;
      targetHoNgocWeight = 0.35;
    } else if (this.finaleStage === 'reform_tree') {
      targetAscendY = 0;
      targetOrnamentFade = 1;
      targetHoNgocWeight = 0;
    }

    this.treeAscendY =
      this.finaleStage === 'none'
        ? THREE.MathUtils.damp(this.treeAscendY, 0, 4.0, delta)
        : targetAscendY;
    this.ornamentFade = THREE.MathUtils.damp(
      this.ornamentFade,
      targetOrnamentFade,
      this.finaleStage === 'reform_tree' ? 2.6 : 5.5,
      delta,
    );
    this.hoNgocWeight = THREE.MathUtils.damp(
      this.hoNgocWeight,
      targetHoNgocWeight,
      2.8,
      delta,
    );

    const targetTree = this.mode === 'tree' ? 1 : 0;
    const targetOrn = this.mode === 'ornaments' ? 1 : 0;
    const targetTxt = this.mode === 'merry_christmas' ? 1 : 0;

    this.weightTree = THREE.MathUtils.damp(this.weightTree, targetTree, 3.8, delta);
    this.weightOrnaments = THREE.MathUtils.damp(this.weightOrnaments, targetOrn, 3.8, delta);
    this.weightText = THREE.MathUtils.damp(this.weightText, targetTxt, 3.8, delta);

    _cPrimary.copy(this.treeMaterial.uniforms.uColorPrimary.value);
    _cSecondary.copy(this.treeMaterial.uniforms.uColorSecondary.value);
    _cAccent.copy(this.treeMaterial.uniforms.uColorAccent.value);

    const colorLambda = 5.0;
    _cPrimary.lerp(this.targetPrimary, 1 - Math.exp(-colorLambda * delta));
    _cSecondary.lerp(this.targetSecondary, 1 - Math.exp(-colorLambda * delta));
    _cAccent.lerp(this.targetAccent, 1 - Math.exp(-colorLambda * delta));

    this.treeMaterial.uniforms.uColorPrimary.value.copy(_cPrimary);
    this.treeMaterial.uniforms.uColorSecondary.value.copy(_cSecondary);
    this.treeMaterial.uniforms.uColorAccent.value.copy(_cAccent);
    this.treeMaterial.uniforms.uTime.value = elapsed;
    this.treeMaterial.uniforms.uTextWeight.value = this.weightText;
    this.treeMaterial.uniforms.uHoNgocWeight.value = this.hoNgocWeight;

    this.treeCoreLight.color.copy(_cSecondary);
    this.treeRimLight.color.copy(_cPrimary);
    this.groundGlowMat.color.copy(_cSecondary);
    this.groundGlowMat.opacity = (0.22 + 0.16 * this.weightTree) * this.ornamentFade;

    const starMainMat = this.topperStar.userData.mainMat as THREE.MeshPhysicalMaterial;
    if (starMainMat) {
      _cStar.copy(starMainMat.color).lerp(this.targetStar, 1 - Math.exp(-5 * delta));
      starMainMat.color.copy(_cStar);
      starMainMat.emissive.copy(_cStar);
    }
    this.frameCounter++;
    if (this.autoRotate || this.finaleStage === 'tree_ascend') {
      this.rotateTime += delta;
    }

    const topperTargetY =
      this.weightTree * 5.75 +
      this.weightOrnaments * 4.85 +
      this.weightText * 5.25 +
      this.treeAscendY +
      Math.sin(elapsed * 1.8) * 0.08;
    this.topperStar.position.y = topperTargetY;
    this.topperStar.rotation.y =
      this.rotateTime * (this.finaleStage === 'tree_ascend' ? 2.4 : 0.75);
    const topperScale = Math.max(0.001, (1.0 - this.weightText * 0.45) * this.ornamentFade);
    this.topperStar.scale.setScalar(topperScale);
    this.topperStar.visible = topperScale > 0.03;

    const trunkVisible =
      this.finaleStage === 'none' ||
      this.finaleStage === 'crowd_appear' ||
      this.finaleStage === 'reform_tree';
    const trunkScale = Math.max(0.001, this.weightTree * (trunkVisible ? this.ornamentFade : 0));
    this.trunkGroup.scale.set(trunkScale, trunkScale, trunkScale);
    this.trunkGroup.visible = trunkScale > 0.03;

    // Update Secret Red Gift Box under the tree
    const giftVisibleScale = Math.max(
      0.001,
      (1.0 - this.weightText * 0.99) *
        (this.finaleStage === 'none' || this.finaleStage === 'reform_tree'
          ? this.ornamentFade
          : 0.001),
    );
    this.secretGiftBox.visible = giftVisibleScale > 0.05;
    const targetGiftScale = giftVisibleScale * (this.secretGiftHovered ? 1.14 : 1.0);
    this.secretGiftScale = THREE.MathUtils.damp(this.secretGiftScale, targetGiftScale, 8.0, delta);
    this.secretGiftBox.scale.setScalar(this.secretGiftScale);

    const wave = 0.5 + 0.5 * Math.sin(elapsed * 1.85);
    const giftMats = this.secretGiftBox.userData.shimmerMaterials as THREE.Material[] | undefined;
    if (giftMats) {
      const boxOpacity = this.secretGiftHovered ? 1.0 : 0.28 + wave * 0.72;
      for (let m = 0; m < giftMats.length; m++) {
        giftMats[m].opacity = boxOpacity;
      }
    }
    const giftAura = this.secretGiftBox.userData.auraRing as THREE.Mesh | undefined;
    if (giftAura) {
      giftAura.scale.setScalar(0.95 + wave * 0.22);
    }

    // Update 7,600 Main Particles (half-rate while camera is active to cut CPU/GPU upload in half)
    const shouldUpdateParticles =
      !this.cameraActive ||
      this.finaleStage !== 'none' ||
      this.frameCounter % 2 === 0;
    const pDelta = this.cameraActive && this.finaleStage === 'none' ? delta * 2 : delta;

    if (shouldUpdateParticles) {
      const posAttr = this.treeGeometry.getAttribute('position') as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;

      if (this.finaleStage === 'firework_explode') {
        const drag = Math.exp(-1.15 * delta);
        const fenceClampR = GARDEN_FENCE.hedgeInnerRadius - 0.42;
        const fenceMaxY = GARDEN_FENCE.hedgeHeight + 0.5;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          this.velFirework[i3] *= drag;
          this.velFirework[i3 + 1] = this.velFirework[i3 + 1] * drag - 1.35 * delta;
          this.velFirework[i3 + 2] *= drag;

          let nx = this.posFirework[i3] + this.velFirework[i3] * delta;
          const ny = Math.max(0.2, this.posFirework[i3 + 1] + this.velFirework[i3 + 1] * delta);
          let nz = this.posFirework[i3 + 2] + this.velFirework[i3 + 2] * delta;

          // Keep particles near fence height clear of the hedges and arch gate pillars
          if (ny <= fenceMaxY) {
            const distXZ = Math.hypot(nx, nz);
            if (distXZ >= fenceClampR || isPointNearFenceOrGate(nx, nz, 0.3)) {
              const targetR =
                distXZ >= fenceClampR
                  ? fenceClampR - 0.15
                  : GARDEN_FENCE.hedgeInnerRadius - 1.85;
              const scale = targetR / Math.max(distXZ, 0.001);
              nx *= scale;
              nz *= scale;
              this.velFirework[i3] *= -0.25;
              this.velFirework[i3 + 2] *= -0.25;
            }
          }

          this.posFirework[i3] = nx;
          this.posFirework[i3 + 1] = ny;
          this.posFirework[i3 + 2] = nz;

          posArr[i3] = nx;
          posArr[i3 + 1] = ny;
          posArr[i3 + 2] = nz;
        }
      } else if (this.finaleStage === 'ho_ngoc_text') {
        const aspect = Math.max(
          0.45,
          this.container.clientWidth / Math.max(1, this.container.clientHeight),
        );
        const visibleWidth =
          2 * 11.2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * aspect;
        const textScale = THREE.MathUtils.clamp((visibleWidth * 0.78) / 8.4, 0.42, 1.0);
        const centerY = 3.65;
        const k = 1 - Math.exp(-2.8 * delta);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          const ph = this.phases[i];
          const tx = this.posHoNgoc[i3] * textScale;
          const ty =
            centerY +
            (this.posHoNgoc[i3 + 1] - centerY) * textScale +
            Math.sin(elapsed * 1.5 + ph * 0.4) * 0.02;
          const tz = this.posHoNgoc[i3 + 2] * textScale;

          posArr[i3] += (tx - posArr[i3]) * k;
          posArr[i3 + 1] += (ty - posArr[i3 + 1]) * k;
          posArr[i3 + 2] += (tz - posArr[i3 + 2]) * k;
        }
      } else if (this.finaleStage === 'collapse_fall') {
        // Particles crumble & collapse downward onto the snowy ground, kept inside the fence
        const drag = Math.exp(-0.8 * delta);
        const fenceClampR = GARDEN_FENCE.hedgeInnerRadius - 0.48;
        const fenceMaxY = GARDEN_FENCE.hedgeHeight + 0.5;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          this.velFirework[i3] *= drag;
          this.velFirework[i3 + 1] -= 6.8 * delta;
          this.velFirework[i3 + 2] *= drag;

          let nx = this.posFirework[i3] + this.velFirework[i3] * delta;
          let ny = this.posFirework[i3 + 1] + this.velFirework[i3 + 1] * delta;
          let nz = this.posFirework[i3 + 2] + this.velFirework[i3 + 2] * delta;

          if (ny < 0.12) {
            ny = 0.12 + (i % 7) * 0.03;
            this.velFirework[i3 + 1] *= -0.18;
            this.velFirework[i3] *= 0.65;
            this.velFirework[i3 + 2] *= 0.65;
          }

          if (ny <= fenceMaxY) {
            const distXZ = Math.hypot(nx, nz);
            if (distXZ >= fenceClampR || isPointNearFenceOrGate(nx, nz, 0.35)) {
              const targetR =
                distXZ >= fenceClampR
                  ? fenceClampR - 0.12
                  : GARDEN_FENCE.hedgeInnerRadius - 1.9;
              const scale = targetR / Math.max(distXZ, 0.001);
              nx *= scale;
              nz *= scale;
              this.velFirework[i3] *= 0.35;
              this.velFirework[i3 + 2] *= 0.35;
            }
          }

          this.posFirework[i3] = nx;
          this.posFirework[i3 + 1] = ny;
          this.posFirework[i3 + 2] = nz;

          posArr[i3] = nx;
          posArr[i3 + 1] = ny;
          posArr[i3 + 2] = nz;
        }
      } else if (this.finaleStage === 'reform_tree') {
        // Swirl smoothly back up into the Christmas tree
        const k = 1 - Math.exp(-3.4 * delta);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          const ph = this.phases[i];
          const breathe = Math.sin(elapsed * 1.4 + ph) * 0.025;
          const tx = this.posTree[i3] * (1 + breathe);
          const ty = this.posTree[i3 + 1];
          const tz = this.posTree[i3 + 2] * (1 + breathe);

          posArr[i3] += (tx - posArr[i3]) * k;
          posArr[i3 + 1] += (ty - posArr[i3 + 1]) * k;
          posArr[i3 + 2] += (tz - posArr[i3 + 2]) * k;
        }
      } else {
        const wT = this.weightTree;
        const wO = this.weightOrnaments;
        const wM = this.weightText;
        const useTree = wT > 0.001;
        const useOrn = wO > 0.001;
        const useTxt = wM > 0.001;
        const swirlAngle = this.rotateTime * 0.18 * wO;
        const cosS = useOrn ? Math.cos(swirlAngle) : 1;
        const sinS = useOrn ? Math.sin(swirlAngle) : 0;

        const spinBoost =
          this.finaleStage === 'tree_ascend'
            ? (this.finaleTime - 2.8) * 1.9
            : 0;
        const cosA = Math.cos(spinBoost);
        const sinA = Math.sin(spinBoost);
        const k = 1 - Math.exp(-8.5 * pDelta);
        const ascendY = this.treeAscendY;
        const posTree = this.posTree;
        const posOrnaments = this.posOrnaments;
        const posText = this.posText;
        const phases = this.phases;
        const t14 = elapsed * 1.4;
        const t09 = elapsed * 0.9;
        const t16 = elapsed * 1.6;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          const ph = phases[i];
          let targetX = 0;
          let targetY = 0;
          let targetZ = 0;

          if (useTree) {
            const breathe = 1 + Math.sin(t14 + ph) * 0.025;
            const txRaw = posTree[i3] * breathe;
            const tzRaw = posTree[i3 + 2] * breathe;
            const tx = spinBoost !== 0 ? txRaw * cosA - tzRaw * sinA : txRaw;
            const tz = spinBoost !== 0 ? txRaw * sinA + tzRaw * cosA : tzRaw;
            targetX += tx * wT;
            targetY += (posTree[i3 + 1] + ascendY) * wT;
            targetZ += tz * wT;
          }

          if (useOrn) {
            const oxRaw = posOrnaments[i3];
            const ozRaw = posOrnaments[i3 + 2];
            targetX += (oxRaw * cosS - ozRaw * sinS) * wO;
            targetY += (posOrnaments[i3 + 1] + Math.sin(t09 + ph) * 0.15) * wO;
            targetZ += (oxRaw * sinS + ozRaw * cosS) * wO;
          }

          if (useTxt) {
            targetX += posText[i3] * wM;
            targetY += (posText[i3 + 1] + Math.sin(t16 + ph * 0.5) * 0.025) * wM;
            targetZ += posText[i3 + 2] * wM;
          }

          posArr[i3] += (targetX - posArr[i3]) * k;
          posArr[i3 + 1] += (targetY - posArr[i3 + 1]) * k;
          posArr[i3 + 2] += (targetZ - posArr[i3 + 2]) * k;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Update 3D Ornaments
    this.ornamentGroup.visible = this.ornamentFade > 0.02;
    const spinBoost =
      this.finaleStage === 'tree_ascend' ? (this.finaleTime - 2.8) * 1.9 : 0;
    const cosA = Math.cos(spinBoost);
    const sinA = Math.sin(spinBoost);

    for (let i = 0; i < this.ornaments.length; i++) {
      const orn = this.ornaments[i];
      const angleNow = orn.orbitAngle + this.rotateTime * 0.22;
      const floatX = Math.cos(angleNow) * orn.orbitRadius;
      const floatY = orn.orbitY + Math.sin(elapsed * 1.4 + orn.phase) * 0.22;
      const floatZ = Math.sin(angleNow) * orn.orbitRadius;

      const textRingX = Math.cos(angleNow * 0.7) * (orn.orbitRadius + 2.5);
      const textRingY = 1.2 + (i % 4) * 1.15 + Math.sin(elapsed + orn.phase) * 0.15;
      const textRingZ = -1.6 + Math.sin(angleNow * 0.7) * 1.5;

      const treeX =
        spinBoost !== 0
          ? orn.treePos.x * cosA - orn.treePos.z * sinA
          : orn.treePos.x;
      const treeZ =
        spinBoost !== 0
          ? orn.treePos.x * sinA + orn.treePos.z * cosA
          : orn.treePos.z;

      _v3A.set(
        treeX * this.weightTree +
          floatX * this.weightOrnaments +
          textRingX * this.weightText,
        (orn.treePos.y + this.treeAscendY) * this.weightTree +
          floatY * this.weightOrnaments +
          textRingY * this.weightText,
        treeZ * this.weightTree +
          floatZ * this.weightOrnaments +
          textRingZ * this.weightText,
      );

      orn.mesh.position.lerp(_v3A, 1 - Math.exp(-7.5 * delta));

      if (this.weightOrnaments > 0.2) {
        orn.mesh.rotation.y = this.rotateTime * 0.45 + orn.phase;
        orn.mesh.rotation.z = Math.sin(elapsed * 1.2 + orn.phase) * 0.08;
      } else {
        orn.mesh.rotation.y = orn.phase + Math.sin(this.rotateTime * 0.7 + orn.phase) * 0.15;
        orn.mesh.rotation.z = Math.sin(elapsed * 1.5 + orn.phase) * 0.04;
      }

      const isHovered = this.hoveredOrnament === orn;
      const targetScale =
        orn.baseScale *
        this.ornamentFade *
        (this.weightOrnaments > 0.35 ? 1.28 : 1.0) *
        (isHovered ? 1.26 : 1.0);
      orn.currentScale = THREE.MathUtils.damp(orn.currentScale, targetScale, 8.0, delta);
      orn.mesh.scale.setScalar(Math.max(0.001, orn.currentScale));
    }

    // Update GPU-driven snowfall time (zero CPU loop & zero buffer upload)
    this.snowTime += delta * this.snowConfig.speed;
    this.snowMaterial.uniforms.uSnowTime.value = this.snowTime;

    // Update Sparkle Bursts
    const burstAttr = this.burstGeometry.getAttribute('position') as THREE.BufferAttribute;
    const burstArr = burstAttr.array as Float32Array;
    let burstDirty = false;
    for (let i = 0; i < this.burstPool.length; i++) {
      const bp = this.burstPool[i];
      if (bp.life > 0) {
        bp.life -= delta;
        bp.vel.y -= 2.4 * delta;
        bp.pos.addScaledVector(bp.vel, delta);
        burstArr[i * 3] = bp.pos.x;
        burstArr[i * 3 + 1] = bp.pos.y;
        burstArr[i * 3 + 2] = bp.pos.z;
        if (bp.life <= 0) {
          burstArr[i * 3 + 1] = -100;
        }
        burstDirty = true;
      }
    }
    if (burstDirty) {
      burstAttr.needsUpdate = true;
    }

    if (this.hasCamPreset) {
      const k = 1 - Math.exp(-4.5 * delta);
      this.camera.position.lerp(this.camPresetTargetPos, k);
      this.controls.target.lerp(this.camPresetTargetLook, k);
      if (
        this.camera.position.distanceTo(this.camPresetTargetPos) < 0.05 &&
        this.controls.target.distanceTo(this.camPresetTargetLook) < 0.05
      ) {
        this.hasCamPreset = false;
      }
    }

    this.controls.update();
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelFrame();
    this.cleanupListeners();
    this.controls.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        geometries.add(mesh.geometry);
      }
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => materials.add(m));
      } else if (mat) {
        materials.add(mat);
      }
    });

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    disposeSharedOrnamentCaches();

    this.groundTex?.dispose();
    this.glowTex?.dispose();
    this.scene.environment?.dispose();
    this.ornamentById.clear();

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
