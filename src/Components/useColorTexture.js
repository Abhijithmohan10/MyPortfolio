import { useTexture } from '@react-three/drei'
import { SRGBColorSpace } from 'three'

export default function useColorTexture(input) {
    const textures = useTexture(input)
    const textureList = Array.isArray(textures) ? textures : [textures]

    textureList.forEach((texture) => {
        texture.colorSpace = SRGBColorSpace
        texture.flipY = false
        texture.needsUpdate = true
    })

    return textures
}
