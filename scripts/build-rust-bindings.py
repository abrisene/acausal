#!/usr/bin/env python3
"""Build the dependency-free Rust core for native Python and JS WebAssembly with remapped paths."""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
offline = "--offline" in sys.argv[1:]

cargo_home = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo")).resolve()
remap = f"--remap-path-prefix={cargo_home}=/cargo --remap-path-prefix={root}=/src"
env = os.environ.copy()
existing = env.get("RUSTFLAGS", "").strip()
env["RUSTFLAGS"] = f"{existing} {remap}".strip()

# `--config` arguments pass through to cargo.
base_cmd = ["cargo", "rustc", "--lib", "--release", *[a for a in sys.argv[1:] if a != "--offline"]]
if offline:
    base_cmd.append("--offline")

# On macOS a library records the path it was built at unless it is given a name.
name = ["--", "-C", "link-arg=-Wl,-install_name,@rpath/libacausal.dylib"] if sys.platform == "darwin" else []
builds = [
    subprocess.Popen([*base_cmd, *name], cwd=root, env=env),
    subprocess.Popen([*base_cmd, "--target", "wasm32-unknown-unknown"], cwd=root, env=env),
]
if any([build.wait() for build in builds]):
    sys.exit("a build failed")

target = Path(os.environ.get("CARGO_TARGET_DIR", root / "target"))
if not target.is_absolute():
    target = root / target

native_name = (
    "libacausal.dylib"
    if sys.platform == "darwin"
    else "acausal.dll"
    if sys.platform == "win32"
    else "libacausal.so"
)
native = root / "bindings" / "python" / "acausal" / "_native"
native.mkdir(parents=True, exist_ok=True)
javascript = root / "bindings" / "javascript"
javascript.mkdir(parents=True, exist_ok=True)

shutil.copyfile(target / "release" / native_name, native / native_name)
shutil.copyfile(target / "wasm32-unknown-unknown" / "release" / "acausal.wasm", javascript / "acausal.wasm")
print(f"Built native library and wasm: {native / native_name}, {javascript / 'acausal.wasm'}")
