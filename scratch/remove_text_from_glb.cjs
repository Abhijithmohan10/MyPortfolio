/**
 * Permanently removes the 3D "MAXIME HOUSE" text from House.glb
 * by decoding WallExtMerge Draco mesh, collapsing text vertices (Z > 4.025),
 * writing them back as plain (non-Draco) buffers, and saving the GLB.
 */
const draco3d = require('draco3d');
const fs = require('fs');

draco3d.createDecoderModule().then(draco => {
  const glbPath = 'public/Model/House.glb';
  const glbBuffer = fs.readFileSync(glbPath);

  // Parse GLB header
  const jsonLength = glbBuffer.readUInt32LE(12);
  const gltf = JSON.parse(glbBuffer.toString('utf8', 20, 20 + jsonLength));
  const binChunkStart = 20 + jsonLength;
  const binLength = glbBuffer.readUInt32LE(binChunkStart + 4);
  let binBuffer = Buffer.from(glbBuffer.subarray(binChunkStart + 8, binChunkStart + 8 + binLength));

  // Find WallExtMerge mesh (mesh index 10)
  const meshIdx = 10;
  const prim = gltf.meshes[meshIdx].primitives[0];
  const dracoExt = prim.extensions.KHR_draco_mesh_compression;
  const bvIdx = dracoExt.bufferView;
  const bv = gltf.bufferViews[bvIdx];
  const dracoOffset = bv.byteOffset || 0;
  const dracoData = binBuffer.subarray(dracoOffset, dracoOffset + bv.byteLength);

  // Decode Draco mesh
  const decBuffer = new draco.DecoderBuffer();
  decBuffer.Init(new Int8Array(dracoData), dracoData.byteLength);
  const decoder = new draco.Decoder();
  const mesh = new draco.Mesh();
  const status = decoder.DecodeBufferToMesh(decBuffer, mesh);
  if (!status.ok()) { console.error('Draco decode failed:', status.error_msg()); process.exit(1); }

  const numPoints = mesh.num_points();
  const numFaces = mesh.num_faces();
  console.log(`WallExtMerge: ${numPoints} vertices, ${numFaces} faces`);

  // Decode positions
  const posId = decoder.GetAttributeId(mesh, draco.POSITION);
  const posAcc = decoder.GetAttribute(mesh, posId);
  const posData = new draco.DracoFloat32Array();
  decoder.GetAttributeFloatForAllPoints(mesh, posAcc, posData);
  const positions = new Float32Array(numPoints * 3);
  for (let i = 0; i < numPoints * 3; i++) positions[i] = posData.GetValue(i);
  draco.destroy(posData);

  // Collapse text vertices: Z > 4.025 → Z = 4.019
  let collapseCount = 0;
  for (let i = 0; i < numPoints; i++) {
    if (positions[i * 3 + 2] > 4.025) {
      positions[i * 3 + 2] = 4.019;
      collapseCount++;
    }
  }
  console.log(`Collapsed ${collapseCount} text vertices`);

  // Decode UVs using unique ID (avoids semantic mismatch)
  const texcoordAttribId = dracoExt.attributes.TEXCOORD_0;
  const uvAcc = decoder.GetAttributeByUniqueId(mesh, texcoordAttribId);
  const uvData = new draco.DracoFloat32Array();
  decoder.GetAttributeFloatForAllPoints(mesh, uvAcc, uvData);
  const uvs = new Float32Array(numPoints * 2);
  for (let i = 0; i < numPoints * 2; i++) uvs[i] = uvData.GetValue(i);
  draco.destroy(uvData);

  // Decode normals if present
  let normals = null;
  const normalAttribId = dracoExt.attributes.NORMAL;
  if (normalAttribId !== undefined) {
    const normAcc = decoder.GetAttributeByUniqueId(mesh, normalAttribId);
    const normData = new draco.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(mesh, normAcc, normData);
    normals = new Float32Array(numPoints * 3);
    for (let i = 0; i < numPoints * 3; i++) normals[i] = normData.GetValue(i);
    draco.destroy(normData);
  }

  // Decode indices
  const indices = new Uint32Array(numFaces * 3);
  const ia = new draco.DracoInt32Array();
  for (let i = 0; i < numFaces; i++) {
    decoder.GetFaceFromMesh(mesh, i, ia);
    indices[i * 3] = ia.GetValue(0);
    indices[i * 3 + 1] = ia.GetValue(1);
    indices[i * 3 + 2] = ia.GetValue(2);
  }
  draco.destroy(ia);
  draco.destroy(mesh); draco.destroy(decoder); draco.destroy(decBuffer);

  // Helper: align to 4 bytes
  const align4 = n => Math.ceil(n / 4) * 4;

  // Build new buffer data (appended to existing binary, zero-fill old draco view)
  // We'll append new accessors at end of bin buffer
  const posBytes = Buffer.from(positions.buffer);
  const uvBytes = Buffer.from(uvs.buffer);
  const idxBytes = Buffer.from(indices.buffer);
  const normBytes = normals ? Buffer.from(normals.buffer) : null;

  // Compute new offsets in binary buffer
  const baseOffset = align4(binBuffer.length);
  let cursor = baseOffset;

  const posOffset = cursor; cursor += align4(posBytes.length);
  const uvOffset = cursor; cursor += align4(uvBytes.length);
  const idxOffset = cursor; cursor += align4(idxBytes.length);
  let normOffset = null;
  if (normBytes) { normOffset = cursor; cursor += align4(normBytes.length); }

  // Allocate new bin buffer and copy
  const newBin = Buffer.alloc(cursor);
  binBuffer.copy(newBin, 0);
  posBytes.copy(newBin, posOffset);
  uvBytes.copy(newBin, uvOffset);
  idxBytes.copy(newBin, idxOffset);
  if (normBytes) normBytes.copy(newBin, normOffset);

  // Zero out the old Draco bufferView in the new bin (optional cleanup)
  newBin.fill(0, dracoOffset, dracoOffset + bv.byteLength);

  // Add new bufferViews
  const newBvBase = gltf.bufferViews.length;
  gltf.bufferViews.push({ buffer: 0, byteOffset: posOffset, byteLength: posBytes.length, target: 34962 });  // ARRAY_BUFFER
  gltf.bufferViews.push({ buffer: 0, byteOffset: uvOffset, byteLength: uvBytes.length, target: 34962 });
  gltf.bufferViews.push({ buffer: 0, byteOffset: idxOffset, byteLength: idxBytes.length, target: 34963 }); // ELEMENT_ARRAY_BUFFER
  if (normBytes) gltf.bufferViews.push({ buffer: 0, byteOffset: normOffset, byteLength: normBytes.length, target: 34962 });

  // Compute bounding box for positions
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for (let i=0;i<numPoints;i++){
    const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2];
    if(x<minX)minX=x;if(x>maxX)maxX=x;
    if(y<minY)minY=y;if(y>maxY)maxY=y;
    if(z<minZ)minZ=z;if(z>maxZ)maxZ=z;
  }

  // Add new accessors
  const newAccBase = gltf.accessors.length;
  gltf.accessors.push({ bufferView: newBvBase, byteOffset: 0, componentType: 5126, count: numPoints, type: 'VEC3', min:[minX,minY,minZ], max:[maxX,maxY,maxZ] }); // POSITION
  gltf.accessors.push({ bufferView: newBvBase+1, byteOffset: 0, componentType: 5126, count: numPoints, type: 'VEC2' }); // TEXCOORD_0
  gltf.accessors.push({ bufferView: newBvBase+2, byteOffset: 0, componentType: 5125, count: numFaces*3, type: 'SCALAR' }); // indices
  if (normBytes) gltf.accessors.push({ bufferView: newBvBase+3, byteOffset: 0, componentType: 5126, count: numPoints, type: 'VEC3' }); // NORMAL

  // Update primitive to use plain accessors instead of Draco
  delete prim.extensions;
  prim.attributes.POSITION = newAccBase;
  prim.attributes.TEXCOORD_0 = newAccBase + 1;
  if (normBytes) prim.attributes.NORMAL = newAccBase + 2;
  prim.indices = newAccBase + 2;

  // Remove KHR_draco_mesh_compression from extensionsUsed/extensionsRequired if no other mesh uses it
  const stillUsesDraco = gltf.meshes.some((m, idx) => idx !== meshIdx && m.primitives.some(p => p.extensions?.KHR_draco_mesh_compression));
  if (!stillUsesDraco) {
    gltf.extensionsUsed = (gltf.extensionsUsed || []).filter(e => e !== 'KHR_draco_mesh_compression');
    gltf.extensionsRequired = (gltf.extensionsRequired || []).filter(e => e !== 'KHR_draco_mesh_compression');
  }

  // Update buffer size
  gltf.buffers[0].byteLength = newBin.length;

  // Serialize updated JSON
  const jsonStr = JSON.stringify(gltf);
  const jsonBytes = Buffer.from(jsonStr, 'utf8');
  const jsonPadded = align4(jsonBytes.length);
  const jsonBuf = Buffer.alloc(jsonPadded, 0x20); // pad with spaces
  jsonBytes.copy(jsonBuf);

  const binPadded = align4(newBin.length);
  const binBuf = Buffer.alloc(binPadded, 0x00);
  newBin.copy(binBuf);

  // Write GLB
  const totalLength = 12 + 8 + jsonPadded + 8 + binPadded;
  const out = Buffer.alloc(totalLength);
  out.writeUInt32LE(0x46546C67, 0); // magic "glTF"
  out.writeUInt32LE(2, 4);          // version
  out.writeUInt32LE(totalLength, 8);
  out.writeUInt32LE(jsonPadded, 12);
  out.writeUInt32LE(0x4E4F534A, 16); // "JSON"
  jsonBuf.copy(out, 20);
  out.writeUInt32LE(binPadded, 20 + jsonPadded);
  out.writeUInt32LE(0x004E4942, 20 + jsonPadded + 4); // "BIN\0"
  binBuf.copy(out, 20 + jsonPadded + 8);

  fs.writeFileSync(glbPath, out);
  fs.writeFileSync('dist/Model/House.glb', out);
  console.log('Saved modified GLB to', glbPath, 'size:', out.length, 'bytes');
  console.log('Done! MAXIME HOUSE text removed from GLB permanently.');
});
