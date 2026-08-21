import useColorTexture from '../useColorTexture'
import { DoubleSide } from 'three'

export default function Floor(props)
{
    const floorTextures = useColorTexture('./Textures/HDFloorBaked.jpg')

    return <>
        <mesh
            geometry={props.nodes.FloorMerge.geometry}
            position={[0, 1, 0]}
        >
            <meshBasicMaterial map={floorTextures} map-flipY={false} side={ DoubleSide }/>

        </mesh>
    </>
}