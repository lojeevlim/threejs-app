<template>
    <div class="model-container">
        <div ref="container" class="canvas-container"></div>

        <div class="color-panel">
            <label>Selected Model:</label>
            <span v-if="_modelName">{{ _modelName }}</span>
            <label>Selected Material:</label>
            <span v-if="_materialName">{{ _materialName }}</span>

            <input type="color"
                @input="e => setColor(_modelName, _materialName, (e.target as HTMLInputElement).value)" />

            <button @click="replaceSelectedMesh">Replace Selected Part</button>
        </div>
    </div>
</template>



<script setup lang="ts">
    import { ref, onMounted, onBeforeUnmount } from 'vue'
    // import * as THREE from 'three'
    import { useModelLoaderStore } from '../stores/modelLoader'

    const container = ref<HTMLElement | null>(null)
    const modelLoader = useModelLoaderStore()
    const _modelName = ref()
    const _materialName = ref()

    const onClick = (event: MouseEvent) => {
        const renderer = modelLoader.renderer
        if (!renderer) return

        const rect = renderer.domElement.getBoundingClientRect()
        modelLoader.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        modelLoader.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

        modelLoader.raycaster.setFromCamera(modelLoader.mouse, modelLoader.camera())
        const intersects = modelLoader.raycaster.intersectObjects(modelLoader.scene().children, true)

        if (intersects.length > 0) {
            const mesh: any = intersects[0].object
            _modelName.value = mesh.name
            _materialName.value = mesh.material?.name
            console.log('🖱️ Selected Mesh:', mesh.name)
            console.log('🎨 Material:', mesh.material?.name)
        } else {
            console.log('❌ Nothing clicked')
        }
    }

    onMounted(async () => {
        if (!container.value) return

        modelLoader.initScene(container.value)

        await modelLoader.loadModel(
            '/src/objectModels/ImageToStl.com_01-passat-generic-sedan-full-v1/01-passat-generic-sedan-full-v1.obj',
            'obj'
        )

        modelLoader.setObjectPosition(0, 0, 0)
        modelLoader.renderer?.domElement.addEventListener('click', onClick)
        modelLoader.animate()
    })

    onBeforeUnmount(() => {
        modelLoader.renderer?.domElement.removeEventListener('click', onClick)
    })

    const setColor = (modelName?: string, materialName?: string, color?: string) => {
        if (!modelName || !materialName || !color) return
        modelLoader.setMaterialColorByName(modelName, materialName, color)
    }

    const replaceSelectedMesh = async () => {
        if (!_modelName.value) {
            console.warn('⚠️ No mesh selected to replace')
            return
        }

        // const scale = new THREE.Vector3(1, 1, 1) // ⬅️ Adjust scale here

        await modelLoader.replaceMeshByName(
            _modelName.value,
            '/src/objectModels/parts/Truck_tire_with_snow_chains_v1_L1.123c6ba5a4ff-e096-4662-8c4b-a928c8e7d389/13481_Truck_tire_with_snow_chains_v1_l1.obj',
            'obj',
            
        )
    }
</script>

<style scoped>
    .model-container {
        position: relative;
        width: 100%;
        height: 100vh;
    }

    .canvas-container canvas {
        width: 100% !important;
        height: 100% !important;
        display: block;
    }

    .color-panel {
        position: absolute;
        top: 20px;
        left: 20px;
        background: white;
        padding: 10px;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        z-index: 10;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    label {
        font-size: 12px;
        margin-bottom: 2px;
    }
</style>
