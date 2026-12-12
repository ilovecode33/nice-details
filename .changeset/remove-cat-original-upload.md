---
"@ilovecode33/cat-gallery": patch
---

Remove original-file uploads from cat-gallery: the admin page and the bulk script now upload only
the encoded WebP variants + metadata, the `POST /api/admin/photos/:id/original` attach endpoint and
the private `cat-gallery-originals` R2 bucket binding are gone (the bucket is no longer provisioned
by deploy/preview workflows), and purge no longer deletes an archived original. The locally computed
source-hash identity/dedupe is unchanged; the dormant `original_key` D1 column is left in place for
existing databases.
