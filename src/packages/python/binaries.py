"""Bulk binary audit of an add-on VPK.

srctools owns every format here (VPK, MDL, VTF, PCF, BSP); this module only normalises its
facts into JSON with bounded lists. It is the repeatable version of the study's one-off sweep:
companion files and sequence counts for models, format/loop facts for WAVs, parse state for
VTFs, system counts for PCFs and pakfile/entity counts for BSPs.
"""
from __future__ import annotations

import struct
from typing import Any

from srctools.bsp import BSP
from srctools.filesys import VPKFileSystem
from srctools.mdl import Model
from srctools.vtf import VTF

MAX_LIST = 100


def wav_facts(fsys: Any, path: str) -> dict[str, Any]:
    with fsys[path].open_bin() as handle:
        head = handle.read(12)
        if len(head) < 12 or head[:4] != b"RIFF" or head[8:12] != b"WAVE":
            return {"path": path, "error": "not RIFF/WAVE"}
        out: dict[str, Any] = {"path": path, "chunks": []}
        while True:
            header = handle.read(8)
            if len(header) < 8:
                break
            chunk_id, size = struct.unpack("<4sI", header)
            out["chunks"].append(chunk_id.decode("latin1").strip())
            if chunk_id == b"fmt ":
                body = handle.read(min(size, 40))
                if len(body) >= 16:
                    (fmt, channels, rate, _byte_rate, align, bits) = struct.unpack("<HHIIHH", body[:16])
                    out.update({"format": fmt, "channels": channels, "sampleRate": rate,
                                "blockAlign": align, "bits": bits})
            elif chunk_id == b"data":
                out["dataBytes"] = size
                align = out.get("blockAlign") or 1
                out["frames"] = size // align
                rate = out.get("sampleRate")
                out["duration"] = round(out["frames"] / rate, 3) if rate else None
                handle.seek(size, 1)
            else:
                handle.seek(size + (size & 1), 1)
        out["gameReady"] = (out.get("format") == 1 and out.get("bits") == 16 and
                            out.get("channels") in (1, 2) and out.get("sampleRate") in (22050, 44100))
        return out


def addon_binaries(req: dict[str, Any]) -> dict[str, Any]:
    from pathlib import Path

    path = req["path"]
    include_lists = bool(req.get("details", False))
    fs = VPKFileSystem(path)
    entries = [f.path for f in fs]
    lowered = {p.lower(): p for p in entries}
    totals: dict[str, int] = {}
    lists: dict[str, list[Any]] = {}
    problems: list[dict[str, str]] = []

    def record(kind: str, fact: dict[str, Any]) -> None:
        totals[kind] = totals.get(kind, 0) + 1
        if include_lists and len(lists.get(kind, [])) < MAX_LIST:
            lists.setdefault(kind, []).append(fact)
        if fact.get("error") or fact.get("parseError"):
            problems.append({"path": str(fact.get("path", path)),
                             "error": str(fact.get("error") or fact.get("parseError"))})

    for name in sorted(entries):
        low = name.lower()
        kind = None
        if low.endswith(".mdl"):
            kind = "models"
        elif low.endswith(".wav"):
            kind = "sounds"
        elif low.endswith(".vtf"):
            kind = "textures"
        elif low.endswith(".pcf"):
            kind = "particles"
        elif low.endswith(".bsp"):
            kind = "maps"
        if kind is None:
            continue
        try:
            if kind == "models":
                model = Model(fs, fs[name])
                base = low[:-4]
                companions = [ext for ext in ("vvd", "vtx", "phy", "ani")
                              if f"{base}.{ext}" in lowered]
                record(kind, {"path": name, "version": model.version,
                              "sequences": len(model.sequences), "skins": len(model.skins),
                              "cdmaterials": list(model.cdmaterials),
                              "includedModels": len(model.included_models),
                              "companions": companions, "checksum": model.checksum})
            elif kind == "sounds":
                record(kind, wav_facts(fs, name))
            elif kind == "textures":
                with fs[name].open_bin() as handle:
                    vtf = VTF.read(handle, header_only=True)
                record(kind, {"path": name, "version": f"{vtf.version[0]}.{vtf.version[1]}",
                              "width": vtf.width, "height": vtf.height,
                              "frames": vtf.frame_count, "format": str(vtf.format),
                              "mipmaps": vtf.mipmap_count})
            elif kind == "particles":
                with fs[name].open_bin() as handle:
                    data = handle.read()
                record(kind, {"path": name, "bytes": len(data),
                              "systems": data.count(b"<ParticleSystem")})
            elif kind == "maps":
                target = Path(path).parent / Path(name).name
                if not target.exists():
                    record(kind, {"path": name, "note": "extract the BSP beside the VPK to parse it"})
                else:
                    bsp = BSP(str(target))
                    record(kind, {"path": name, "version": str(bsp.version),
                                  "entities": len(list(bsp.ents.entities)),
                                  "pakfile": len(bsp.pakfile.infolist()),
                                  "mapRevision": bsp.map_revision})
        except Exception as exc:  # noqa: BLE001 - a bad asset is a finding, not a crash
            record(kind, {"path": name, "error": f"{type(exc).__name__}: {exc}"})

    return {
        "path": path,
        "entries": len(entries),
        "totals": totals,
        "problems": problems,
        "details": lists if include_lists else {},
        "note": "Parsed with srctools, the same library the sidecar uses for VPK/MDL/VTF/PCF/BSP.",
    }
