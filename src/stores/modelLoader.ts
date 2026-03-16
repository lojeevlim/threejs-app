import { defineStore } from 'pinia'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { OrbitControls } from 'three/examples/jsm/Addons.js'
import { ref } from 'vue'
import { World, Body, Box, Plane, Vec3, Sphere } from 'cannon-es' // Import cannon-es
export const useModelLoaderStore = defineStore('modelLoader', () => {
  const loadedObject = ref<THREE.Object3D | null>(null)
  const renderer = ref<THREE.WebGLRenderer | null>(null)
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  let scene: THREE.Scene
  let camera: THREE.PerspectiveCamera
  let world: World
  let controls: OrbitControls
  let carBody: Body | null = null // Physics body for the car

  const selectedMesh = ref<THREE.Mesh | null>(null)
  const selectedColor = ref('#ffffff')


  const keys: Record<'w' | 'a' | 's' | 'd', boolean> = { w: false, a: false, s: false, d: false }

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase() as keyof typeof keys
    if (key in keys) keys[key] = true
  })

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase() as keyof typeof keys
    if (key in keys) keys[key] = false
  })

  const initScene = (container: HTMLElement) => {
    scene = new THREE.Scene()
    scene.background = new THREE.Color('whitesmoke')

    camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000)
    camera.position.set(3, 2, 7)
    camera.lookAt(0, 0, 0)

    renderer.value = new THREE.WebGLRenderer({ antialias: true })
    renderer.value.setSize(window.innerWidth, window.innerHeight)
    container.appendChild(renderer.value.domElement)

    controls = new OrbitControls(camera, renderer.value.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.enableZoom = true


    world = new World();
    world.gravity.set(0, -9.82, 0); // Set gravity
  
    
    const groundBody = new Body({
      type: Body.STATIC, // can also be achieved by setting the mass to 0
      shape: new Plane(),
    })

    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0) // make it face up
    world.addBody(groundBody)

    const hemiLight = new THREE.HemisphereLight('whitesmoke', 'whitesmoke', 1)
    hemiLight.position.set(0, 20, 0)
    scene.add(hemiLight)

    const dirLight = new THREE.DirectionalLight('whitesmoke', 0.5)
    dirLight.position.set(5, 10, 7)
    scene.add(dirLight)

    const size = 30
    const divisions = 50
    const gridColor = '#DDDAD0'

    const createGridPlane = (rotation: [number, number, number], position: [number, number, number]) => {
      const grid = new THREE.GridHelper(size, divisions, gridColor, gridColor)
      grid.rotation.set(...rotation)
      grid.position.set(...position)
      scene.add(grid)
    }

    createGridPlane([0, 0, 0], [0, 0, 0])
    createGridPlane([0, 0, 0], [0, size, 0])
    createGridPlane([Math.PI / 2, 0, 0], [0, size / 2, size / 2])
    createGridPlane([-Math.PI / 2, 0, 0], [0, size / 2, -size / 2])
    createGridPlane([Math.PI / 2, 0, Math.PI / 2], [-size / 2, size / 2, 0])
    createGridPlane([Math.PI / 2, 0, -Math.PI / 2], [size / 2, size / 2, 0])

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.value?.setSize(window.innerWidth, window.innerHeight)
    })
  }

  const animate = () => {
    requestAnimationFrame(animate)

    if (loadedObject.value && carBody) {
      const speed = 5; // movement speed

      // Forward / Backward (Z axis)
      if (keys.w) carBody.applyForce(new Vec3(0, 0, -speed), carBody.position);
      if (keys.s) carBody.applyForce(new Vec3(0, 0, speed), carBody.position);

      // Left / Right (X axis)
      if (keys.d) carBody.applyForce(new Vec3(-speed, 0, 0), carBody.position);
      if (keys.a) carBody.applyForce(new Vec3(speed, 0, 0), carBody.position);

      // Update the car's position based on the physics simulation
    
      loadedObject.value.position.copy(carBody.position);
      loadedObject.value.quaternion.copy(carBody.quaternion);
    }

    world.step(1 / 60); // Step the physics world
    controls.update()

    renderer.value?.render(scene, camera)
  }

  // const loadModel = async (url: string, format: 'fbx' | 'glb' | 'obj' = 'glb') => {
  //   return new Promise<THREE.Object3D>((resolve, reject) => {
  //     const loader = format === 'fbx' ? new FBXLoader() :
  //       format === 'glb' ? new GLTFLoader() :
  //         new OBJLoader()

  //     loader.load(
  //       url,
  //       (model: any) => {
  //         const object = format === 'glb' ? model.scene : model
  //         object.rotation.x = -Math.PI / 2

  //         const box = new THREE.Box3().setFromObject(object)
  //         object.position.y -= box.min.y

  //         scene.add(object)
  //         loadedObject.value = object


  //         // const color = 'black';
  //         // const intensity = 150;
  //         // const light = new THREE.SpotLight(color, intensity);
  //         // light.position.set(0, 10, 0);
  //         // light.target.position.set(- 5, 0, 0);
  //         // scene.add(light);
  //         // scene.add(light.target);

  //         // const helper = new THREE.SpotLightHelper(light);
  //         // scene.add(helper);

  //         const shape = new Box(new Vec3(1, 0.5, 2)); // Adjust size as needed
  //         carBody = new Body({
  //           mass: 1, // Adjust mass as needed
  //           position: new Vec3(object.position.x, object.position.y + 1, object.position.z), // Start slightly above ground
  //           angularVelocity: new Vec3(0, 0, 0),
  //           linearDamping: 0.1,
  //           angularDamping: 0.1,
  //         });
  //         carBody.addShape(shape);
  //         world.addBody(carBody);
  //         object.traverse((child: any) => {
  //           if (child instanceof THREE.Mesh) {
  //             console.log('🧩 Mesh in Main Model:', child.name)
  //           }
  //         })

  //         resolve(object)
  //       },
  //       undefined,
  //       reject
  //     )
  //   })
  // }

const loadModel = async (url: string, format: 'fbx' | 'glb' | 'obj' = 'glb') => {
  return new Promise<THREE.Object3D>((resolve, reject) => {
    const loader = format === 'fbx' ? new FBXLoader() :
      format === 'glb' ? new GLTFLoader() :
        new OBJLoader()

    loader.load(
      url,
      (model: any) => {
        const object = format === 'glb' ? model.scene : model
        object.rotation.x = -Math.PI / 2

        // --- Try to detect wheels ---
        const wheelMeshes: THREE.Mesh[] = []
        object.traverse((child: any) => {
          if (child instanceof THREE.Mesh) {
            const nameLower = child.name.toLowerCase()
            if (nameLower.includes("wheel") || nameLower.includes("tire")) {
              wheelMeshes.push(child)
            }
          }
        })

        if (wheelMeshes.length > 0) {
          // Get lowest wheel point
          let lowestY = Infinity
          wheelMeshes.forEach((wheel) => {
            const wheelBox = new THREE.Box3().setFromObject(wheel)
            lowestY = Math.min(lowestY, wheelBox.min.y)
          })

          // Shift car so wheels touch ground
          object.position.y -= lowestY
        } else {
          // Fallback: center & lift model manually
          const box = new THREE.Box3().setFromObject(object)
          const center = new THREE.Vector3()
          box.getCenter(center)
          object.position.sub(center)

          const modelHeight = box.max.y - box.min.y
          object.position.y += modelHeight / 2
          object.position.y += 0.1 // manual tweak
        }

        scene.add(object)
        loadedObject.value = object

        // Create physics body
        const shape = new Box(new Vec3(1, 0.5, 2)) // Adjust size as needed
        carBody = new Body({
          mass: 1,
          position: new Vec3(object.position.x, object.position.y + 1, object.position.z),
          angularVelocity: new Vec3(0, 0, 0),
          linearDamping: 0.1,
          angularDamping: 0.1,
        })
        carBody.addShape(shape)
        world.addBody(carBody)

        object.traverse((child: any) => {
          if (child instanceof THREE.Mesh) {
            console.log('🧩 Mesh in Main Model:', child.name)
          }
        })

        resolve(object)
      },
      undefined,
      reject
    )
  })
}

  


  const setMaterialColorByName = (meshName: string, materialName: string, color: string) => {
    const mesh = loadedObject.value?.getObjectByName(meshName) as THREE.Mesh
    if (!mesh || !mesh.material) return

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of materials) {
      if (mat.name === materialName && 'color' in mat && mat.color instanceof THREE.Color) {
        mat.color.set(color)
        mat.needsUpdate = true
      }
    }
  }

  const setObjectPosition = (x: number, y: number, z: number) => {
    loadedObject.value?.position.set(x, y, z)
  }

  const setMeshPositionByName = (meshName: string, x: number, y: number, z: number) => {
    const mesh = loadedObject.value?.getObjectByName(meshName) as THREE.Mesh
    if (mesh) mesh.position.set(x, y, z)
  }

  const loadReplacementModel = (url: string, format: 'fbx' | 'glb' | 'obj' = 'glb') => {
    return new Promise<THREE.Object3D>((resolve, reject) => {
      const loader = format === 'fbx' ? new FBXLoader() :
        format === 'glb' ? new GLTFLoader() :
          new OBJLoader()

      loader.load(
        url,
        (model: any) => {
          const object = format === 'glb' ? model.scene : model

          object.traverse((child: any) => {
            if (child instanceof THREE.Mesh) {
              console.log('🆕 Mesh in Replacement Model:', child.name)
            }
          })

          resolve(object)
        },
        undefined,
        reject
      )
    })
  }

  // const replaceMeshByName = async (
  //   meshName: string,
  //   newModelUrl: string,
  //   format: 'fbx' | 'glb' | 'obj' = 'glb',
  //   scale: THREE.Vector3 = new THREE.Vector3(1, 1, 1) // ⬅️ default 1:1 scale
  // ) => {
  //   const oldMesh = loadedObject.value?.getObjectByName(meshName)
  //   if (!oldMesh || !oldMesh.parent) {
  //     console.warn(`❌ Mesh "${meshName}" not found or has no parent`)
  //     return
  //   }
  //   console.log("oldMesh",oldMesh)

  //   const parent = oldMesh.parent
  //   const localPosition = oldMesh.position.clone()
  //   const localRotation = oldMesh.rotation.clone()

  //   oldMesh.visible = false

  //   const newPart = await loadReplacementModel(newModelUrl, format)

  //   newPart.position.copy(localPosition)
  //   newPart.rotation.copy(localRotation)
  //   newPart.scale.copy(scale) // ⬅️ apply custom scale
  //   newPart.name = `${meshName}_replacement`

  //   parent.add(newPart)
  // }


  const replaceMeshByName = async (
    meshName: string,
    newModelUrl: string,
    format: 'fbx' | 'glb' | 'obj' = 'glb'
  ) => {
    const oldMesh = loadedObject.value?.getObjectByName(meshName)
    if (!oldMesh || !oldMesh.parent) {
      console.warn(`❌ Mesh "${meshName}" not found or has no parent`)
      return
    }

    console.log("📏 Replacing mesh:", meshName)

    const parent = oldMesh.parent

    // Get old mesh bounding box center in world coordinates
    const oldBox = new THREE.Box3().setFromObject(oldMesh)
    const oldCenterWorld = new THREE.Vector3()
    oldBox.getCenter(oldCenterWorld)

    // Hide old mesh
    oldMesh.visible = false

    // Load the replacement model
    const newPart = await loadReplacementModel(newModelUrl, format)

    // Compute bounding boxes
    const newBox = new THREE.Box3().setFromObject(newPart)
    const newCenter = new THREE.Vector3()
    newBox.getCenter(newCenter)

    const newSize = new THREE.Vector3()
    const oldSize = new THREE.Vector3()
    newBox.getSize(newSize)
    oldBox.getSize(oldSize)

    // Calculate uniform scale ratio
    const scaleRatio = new THREE.Vector3(
      oldSize.x / newSize.x + 0.002,
      oldSize.y / newSize.y + 0.002,
      oldSize.z / newSize.z + 0.002,
    )
    const uniformScale = Math.min(scaleRatio.x, scaleRatio.y, scaleRatio.z)
    newPart.scale.setScalar(uniformScale)

    // Recalculate center after scaling
    const scaledNewBox = new THREE.Box3().setFromObject(newPart)
    const scaledNewCenter = new THREE.Vector3()
    scaledNewBox.getCenter(scaledNewCenter)

    // Compute offset in world space
    const offset = new THREE.Vector3().subVectors(oldCenterWorld, scaledNewCenter)

    // Set world position directly
    newPart.position.copy(scaledNewCenter).add(offset)

    // Convert to local position relative to parent
    newPart.position.copy(parent.worldToLocal(newPart.position.clone()))

    // Slightly adjust in Y-axis (up/down)
    newPart.position.y += 0.05 // adjust this value as needed
    newPart.position.z += -0.3
    newPart.rotation.z = -Math.PI / 1.5
    // newPart.rotation.set(0, Math.PI / 2, 0)
    // Add to scene
    newPart.name = `${meshName}_replacement`
    parent.add(newPart)

    console.log("✅ Replacement completed:", newPart.name)
  }



  const replaceAndRemoveMeshByName = async (
    meshName: string,
    newModelUrl: string,
    format: 'fbx' | 'glb' | 'obj' = 'glb'
  ) => {
    const oldMesh = loadedObject.value?.getObjectByName(meshName)
    if (!oldMesh || !oldMesh.parent) {
      console.warn(`❌ Mesh "${meshName}" not found or has no parent`)
      return
    }

    const parent = oldMesh.parent
    const localPosition = oldMesh.position.clone()
    const localRotation = oldMesh.rotation.clone()
    const localScale = oldMesh.scale.clone()

    parent.remove(oldMesh)

    const newPart = await loadReplacementModel(newModelUrl, format)
    newPart.position.copy(localPosition)
    newPart.rotation.copy(localRotation)
    newPart.scale.copy(localScale)
    newPart.name = `${meshName}_replacement`

    parent.add(newPart)
  }

  return {
    loadedObject,
    renderer,
    camera: () => camera,
    scene: () => scene,
    controls: () => controls,
    raycaster,
    mouse,
    selectedMesh,
    selectedColor,
    initScene,
    loadModel,
    animate,
    setMaterialColorByName,
    setObjectPosition,
    setMeshPositionByName,
    replaceMeshByName,
    replaceAndRemoveMeshByName
  }
})
