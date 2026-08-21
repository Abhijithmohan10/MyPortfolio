import useColorTexture from '../useColorTexture'

export default function Bedroom(props)
{
    const bedroomTextures = useColorTexture('./Textures/BedroomBaked.jpg')

    return <>
        <mesh
            geometry={props.nodes.BedroomMerge.geometry}
            position={[2.9, 4.139, -0.1]}
            rotation={[0, -1.571, 0]}
        >
            <meshBasicMaterial map={bedroomTextures} map-flipY={false} />
        </mesh>
    </>
}