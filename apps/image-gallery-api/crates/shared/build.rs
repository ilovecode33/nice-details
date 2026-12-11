fn main() {
    // Use the vendored protoc binary so no system protobuf toolchain is needed.
    unsafe { std::env::set_var("PROTOC", protoc_bin_vendored::protoc_bin_path().unwrap()); }

    let manifest = std::path::PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
    // proto/gallery.proto lives in the shared TS package (single source of
    // truth for Rust + TS): apps/image-gallery-api/crates/shared -> repo root.
    let proto_dir = manifest.join("../../../../packages/image-gallery-shared/proto");
    let proto_file = proto_dir.join("gallery.proto");

    prost_build::Config::new()
        // Inject serde so generated Rust types serialize to the same camelCase
        // JSON that the TypeScript side uses.
        .type_attribute(".", "#[derive(serde::Serialize, serde::Deserialize)]")
        .type_attribute(".", "#[serde(rename_all = \"camelCase\")]")
        .compile_protos(&[proto_file], &[proto_dir])
        .expect("failed to compile protobuf schema");
}
