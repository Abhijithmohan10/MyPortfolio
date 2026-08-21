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

  const prim = gltf.meshes[1].primitives[0]; // RoofMerge
  const dracoExt = prim.extensions.KHR_draco_mesh_compression;
  const bv = gltf.bufferViews[dracoExt.bufferView];
  const offset = (bv.byteOffset || 0);
  const bufData = binChunk.subarray(offset, offset + bv.byteLength);
  const pos = decodeDracoMesh(bufData);

  const decBuffer = new draco.DecoderBuffer();
  decBuffer.Init(new Int8Array(bufData), bufData.byteLength);
  const decoder = new draco.Decoder();
  const decMesh = new draco.Mesh();
  decoder.DecodeBufferToMesh(decBuffer, decMesh);
  const numFaces = decMesh.num_faces();
  const ind = new Uint32Array(numFaces * 3);
  const ia = new draco.DracoInt32Array();
  for (let i = 0; i < numFaces; i++) {
    decoder.GetFaceFromMesh(decMesh, i, ia);
    ind[i * 3] = ia.GetValue(0);
    ind[i * 3 + 1] = ia.GetValue(1);
    ind[i * 3 + 2] = ia.GetValue(2);
  }

  const numPoints = pos.length / 3;
  const adj = Array.from({length: numPoints}, () => []);
  for (let i = 0; i < ind.length; i += 3) {
    const a = ind[i], b = ind[i+1], c = ind[i+2];
    adj[a].push(b, c); adj[b].push(a, c); adj[c].push(a, b);
  }
  const visited = new Array(numPoints).fill(false);
  const clusters = [];
  for (let i = 0; i < numPoints; i++) {
    if (visited[i]) continue;
    const cl = []; const q = [i]; visited[i] = true;
    while (q.length > 0) {
      const curr = q.pop(); cl.push(curr);
      for (const n of adj[curr]) { if (!visited[n]) { visited[n] = true; q.push(n); } }
    }
    clusters.push(cl);
  }

  console.log('Total clusters in RoofMerge:', clusters.length);
  clusters.forEach((cl, idx) => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    cl.forEach(v => {
      const x = pos[v*3], y = pos[v*3+1], z = pos[v*3+2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    });
    if (maxZ > 0.40) {
      console.log('Cluster ' + idx + ': verts=' + cl.length + ' X:[' + minX.toFixed(2) + ',' + maxX.toFixed(2) + '] Y:[' + minY.toFixed(2) + ',' + maxY.toFixed(2) + '] Z:[' + minZ.toFixed(2) + ',' + maxZ.toFixed(2) + ']');
    }
  });
});
