// Share the same standalone-GLB checks between the single and paired views.
function checkBio3dGlb(data) {
  if (data.byteLength < 24) throw Error();
  const v = new DataView(data), n = v.getUint32(12, true);
  if (v.getUint32(0, true) !== 0x46546c67 || v.getUint32(4, true) !== 2 ||
      v.getUint32(8, true) !== data.byteLength || v.getUint32(16, true) !== 0x4e4f534a ||
      n > 16 * 1024 * 1024 || n > data.byteLength - 20) throw Error();
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, n)));
  if (j.asset?.version !== "2.0" ||
      [...(j.buffers || []), ...(j.images || [])].some(p => p.uri && !/^data:/i.test(p.uri)) ||
      (j.extensionsUsed || []).some(x => ["KHR_draco_mesh_compression",
        "EXT_meshopt_compression", "KHR_texture_basisu"].includes(x))) throw Error();
}
