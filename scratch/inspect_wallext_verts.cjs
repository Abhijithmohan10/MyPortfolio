const draco3d = require('draco3d');
const fs = require('fs');

draco3d.createDecoderModule().then(draco => {
  function decodeDracoMesh(bufferViewData) {
    const buffer = new draco.DecoderBuffer();
    buffer.Init(new Int8Array(bufferViewData), bufferViewData.byteLength);
    const decoder = new draco.Decoder();
    const mesh = new draco.Mesh();
    decoder.DecodeBufferToMesh(buffer, mesh);

    const numPoints = mesh.num_points();
    const posId = decoder.GetAttributeId(mesh, draco.POSITION);
    const posAcc = decoder.GetAttribute(mesh, posId);
    const posData = new draco.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(mesh, posAcc, posData);
    const posArr = new Float32Array(numPoints * 3);
    for (let i = 0; i < numPoints * 3; i++) posArr[i] = posData.GetValue(i);
    draco.destroy(posData); draco.destroy(mesh); draco.destroy(decoder); draco.destroy(buffer);
    return posArr;
  }

  const glbBuffer = fs.readFileSync('public/Model/House.glb');
  const jsonLength = glbBuffer.readUInt32LE(12);
  const gltf = JSON.parse(glbBuffer.toString('utf8', 20, 20 + jsonLength));
  const binChunk = glbBuffer.subarray(20 + jsonLength + 8);

  const prim = gltf.meshes[10].primitives[0]; // WallExtMerge
  const dracoExt = prim.extensions.KHR_draco_mesh_compression;
  const bv = gltf.bufferViews[dracoExt.bufferView];
  const offset = (bv.byteOffset || 0);
  const bufData = binChunk.subarray(offset, offset + bv.byteLength);
  const pos = decodeDracoMesh(bufData);

  const numPoints = pos.length / 3;
  console.log('WallExtMerge total vertices:', numPoints);

  const textVerts = [];
  for (let i = 0; i < numPoints; i++) {
    const x = pos[i*3], y = pos[i*3+1], z = pos[i*3+2];
    // Check all vertices where Z > 4.01
    if (z > 4.015) {
      textVerts.push({ i, x, y, z });
    }
  }

  console.log('Vertices with Z > 4.015:', textVerts.length);
  textVerts.forEach(v => console.log(`   Vert ${v.i}: X=${v.x.toFixed(3)}, Y=${v.y.toFixed(3)}, Z=${v.z.toFixed(3)}`));
});
