import * as THREE from 'three';

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Sky blue

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(100, 100, 50);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
scene.add(dirLight);

// Track (Ground)
const trackGeometry = new THREE.PlaneGeometry(500, 500);
const trackMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
const track = new THREE.Mesh(trackGeometry, trackMaterial);
track.rotation.x = -Math.PI / 2;
track.receiveShadow = true;
scene.add(track);

// Grid helper to see movement better
const gridHelper = new THREE.GridHelper(500, 50);
scene.add(gridHelper);

// Player (Kart)
const kartGroup = new THREE.Group();
scene.add(kartGroup);

// Simple Kart Body
const bodyGeometry = new THREE.BoxGeometry(1, 0.5, 2);
const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
body.position.y = 0.5;
body.castShadow = true;
kartGroup.add(body);

// Wheels
const wheelGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 32);
const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });

const wheels = [];
const wheelPositions = [
    { x: -0.6, y: 0.3, z: -0.7 },
    { x: 0.6, y: 0.3, z: -0.7 },
    { x: -0.6, y: 0.3, z: 0.7 },
    { x: 0.6, y: 0.3, z: 0.7 }
];

wheelPositions.forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(pos.x, pos.y, pos.z);
    wheel.castShadow = true;
    kartGroup.add(wheel);
    wheels.push(wheel);
});

// Physics variables
const player = {
    speed: 0,
    maxSpeed: 0.8,
    acceleration: 0.01,
    friction: 0.005,
    turnSpeed: 0.04,
    angle: 0
};

// Input
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false
};

document.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.code)) keys[e.code] = true;
});

document.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.code)) keys[e.code] = false;
});

// UI
const speedElement = document.getElementById('speed');

// Game Loop
function animate() {
    requestAnimationFrame(animate);

    // Physics Update
    if (keys.ArrowUp) {
        player.speed += player.acceleration;
    } else if (keys.ArrowDown) {
        player.speed -= player.acceleration;
    } else {
        // Friction
        if (player.speed > 0) player.speed -= player.friction;
        if (player.speed < 0) player.speed += player.friction;
        if (Math.abs(player.speed) < player.friction) player.speed = 0;
    }

    // Cap speed
    if (player.speed > player.maxSpeed) player.speed = player.maxSpeed;
    if (player.speed < -player.maxSpeed / 2) player.speed = -player.maxSpeed / 2;

    // Steering
    if (Math.abs(player.speed) > 0.01) {
        const direction = player.speed > 0 ? 1 : -1;
        if (keys.ArrowLeft) player.angle += player.turnSpeed * direction;
        if (keys.ArrowRight) player.angle -= player.turnSpeed * direction;
    }

    // Move Kart
    const newX = kartGroup.position.x - Math.sin(player.angle) * player.speed;
    const newZ = kartGroup.position.z - Math.cos(player.angle) * player.speed;

    // Simple boundary collision (Track is 500x500, so limits are +/- 250)
    // We'll keep the player within +/- 240 to account for kart size
    if (newX > -240 && newX < 240 && newZ > -240 && newZ < 240) {
        kartGroup.position.x = newX;
        kartGroup.position.z = newZ;
    } else {
        // Hit a wall, stop
        player.speed = 0;
    }

    kartGroup.rotation.y = player.angle;

    // Camera Follow
    const relativeCameraOffset = new THREE.Vector3(0, 5, 10);
    const cameraOffset = relativeCameraOffset.applyMatrix4(kartGroup.matrixWorld);
    
    camera.position.lerp(cameraOffset, 0.1);
    camera.lookAt(kartGroup.position);

    // Update UI
    speedElement.innerText = Math.floor(Math.abs(player.speed) * 100) + ' km/h';

    renderer.render(scene, camera);
}

// Add Walls visually
const wallGeometry = new THREE.BoxGeometry(500, 2, 2);
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });

const wall1 = new THREE.Mesh(wallGeometry, wallMaterial);
wall1.position.z = -250;
scene.add(wall1);

const wall2 = new THREE.Mesh(wallGeometry, wallMaterial);
wall2.position.z = 250;
scene.add(wall2);

const wall3 = new THREE.Mesh(wallGeometry, wallMaterial);
wall3.rotation.y = Math.PI / 2;
wall3.position.x = -250;
scene.add(wall3);

const wall4 = new THREE.Mesh(wallGeometry, wallMaterial);
wall4.rotation.y = Math.PI / 2;
wall4.position.x = 250;
scene.add(wall4);

animate();

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
