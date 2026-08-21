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
    draco.destroy(posData);

    const uvId = decoder.GetAttributeId(mesh, draco.TEXCOORD);
    let uvArr = null;
    if (uvId !== -1) {
      const uvAcc = decoder.GetAttribute(mesh, uvId);
      const uvNumComp = uvAcc.num_components();
      const uvData = new draco.DracoFloat32Array();
      decoder.GetAttributeFloatForAllPoints(mesh, uvAcc, uvData);
      uvArr = new Float32Array(numPoints * 2);
      for (let i = 0; i < numPoints; i++) {
        uvArr[i * 2] = uvData.GetValue(i * uvNumComp);
        uvArr[i * 2 + 1] = uvData.GetValue(i * uvNumComp + 1);
      }
      draco.destroy(uvData);
    }

    draco.destroy(mesh); draco.destroy(decoder); draco.destroy(buffer);
    return { pos: posArr, uv: uvArr };
  }

  const glbBuffer = fs.readFileSync('public/Model/House.glb');
  const jsonLength = glbBuffer.readUInt32LE(12);
  const gltf = JSON.parse(glbBuffer.toString('utf8', 20, 20 + jsonLength));
  const binChunk = glbBuffer.subarray(20 + jsonLength + 8);

  const prim = gltf.meshes[10].primitives[0];
  const dracoExt = prim.extensions.KHR_draco_mesh_compression;
  const bv = gltf.bufferViews[dracoExt.bufferView];
  const offset = (bv.byteOffset || 0);
  const bufData = binChunk.subarray(offset, offset + bv.byteLength);
  const decoded = decodeDracoMesh(bufData);

  console.log('Upper wall vertices UV coordinates:');
  [828, 829, 852, 853, 352, 353, 358, 359].forEach(idx => {
    if (decoded.uv) {
      const u = decoded.uv[idx * 2];
      const v = decoded.uv[idx * 2 + 1];
      console.log(`Vert ${idx}: U=${u.toFixed(4)} (px: ${Math.round(u * 1024)}), V=${v.toFixed(4)} (px: ${Math.round((1 - v) * 1024)})`);
    }
  });
});
