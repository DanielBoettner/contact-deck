"""Check actual browser screenshots and PNG exports with libzbar, optional OpenCV."""
from pathlib import Path
import ctypes as C, ctypes.util, json
from PIL import Image
z=C.CDLL(ctypes.util.find_library("zbar"));P=C.c_void_p
for name,args,rest in [("zbar_image_scanner_create",[],P),("zbar_image_create",[],P),("zbar_image_set_format",[P,C.c_ulong],None),("zbar_image_set_size",[P,C.c_uint,C.c_uint],None),("zbar_image_set_data",[P,P,C.c_ulong,P],None),("zbar_scan_image",[P,P],C.c_int),("zbar_image_first_symbol",[P],P),("zbar_symbol_get_data",[P],P),("zbar_symbol_get_data_length",[P],C.c_uint),("zbar_image_destroy",[P],None),("zbar_image_scanner_destroy",[P],None)]:
 fn=getattr(z,name);fn.argtypes=args;fn.restype=rest
out=Path("test-output");rows=[];scanner=z.zbar_image_scanner_create()
try:
 for rec in json.loads((out/"expected.json").read_text()):
  im=Image.open(out/(rec["name"]+".png")).convert("L");raw=im.tobytes();buf=C.create_string_buffer(raw);i=z.zbar_image_create();z.zbar_image_set_format(i,int.from_bytes(b"Y800","little"));z.zbar_image_set_size(i,*im.size);z.zbar_image_set_data(i,C.cast(buf,P),len(raw),None);z.zbar_scan_image(scanner,i);sym=z.zbar_image_first_symbol(i);decoded=C.string_at(z.zbar_symbol_get_data(sym),z.zbar_symbol_get_data_length(sym)).decode("utf-8") if sym else "";z.zbar_image_destroy(i);rows.append({"name":rec["name"],"exact":decoded==rec["payload"],"size":im.size})
finally:z.zbar_image_scanner_destroy(scanner)
(out/"decode.json").write_text(json.dumps(rows,indent=2))
assert all(x["exact"] for x in rows),[x for x in rows if not x["exact"]]
print("Exact decoded QR images:",len(rows))
