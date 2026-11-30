# MinIO storage for the campus deployment

This checkout uses FILESYSTEM_DISK=s3 from the existing static ConfigMap. Uploads
use one AWS_BUCKET, with prefixes community-chat-profile, community-chat-files,
reports-evidence, consultations-chat-files and consultation-files. Prefixes are
created by uploads; do not create buckets or change IAM manually.

## Runtime configuration

The platform-provisioned GitLab variables must be available to the staging job:
- K8S_SECRET_AWS_BUCKET
- K8S_SECRET_AWS_ACCESS_KEY_ID
- K8S_SECRET_AWS_SECRET_ACCESS_KEY

AutoDevops strips K8S_SECRET_. Keep the existing app-secret envFrom reference.
Do not duplicate credentials in Helm values, ConfigMaps or frontend variables.
The existing static ConfigMap supplies AWS_ENDPOINT, AWS_DEFAULT_REGION and
AWS_USE_PATH_STYLE_ENDPOINT=true. AWS_URL is retained for platform compatibility;
file delivery does not use a public MinIO URL. No MINIO_PROXY_URL is required.
Check environment scope and protected-variable availability for the actual job.

## File delivery and permissions

New MinIO uploads store a relative /api/files/<prefix>/<uuid>.<ext> URL in existing
DB columns. No migration is required. The endpoint authenticates the current
session and checks the live DB record before fetching from MinIO on the server.
The user's browser never needs MinIO network access or credentials. Replies use
private,no-store caching; PDF files download as attachments. Uploads are limited
to 10 MiB and allowlisted MIME types. SVG/HTML/executables are not accepted.
MIME allowlisting is not antivirus scanning or comprehensive file inspection.

- Chat media: active channel members; application admins can also access.
- Channel covers: logged-in users for public channels; members/admins for private
  channels. Banned members are denied (except application admin privileges).
- Report evidence: report owner or application ADMIN, even for public reports.
- Consultation documents and chat media: patient or assigned psychologist only.

Public report thumbnails sourced from private evidence are not public anymore.
Their file URLs do not grant access. Do not make evidence public just to restore
thumbnails; a separate approved/redacted cover would need an explicit feature.
A removed DB association also removes access. Orphaned objects from a DB failure
or replaced/deleted attachments need an operational cleanup policy; automatic
cross-system rollback and garbage collection are not implemented in this change.

Existing Supabase URLs are not copied, rewritten or made private by this change.
If FILESYSTEM_DISK is unset or supabase, the shared adapter retains Supabase
uploads, but now rejects missing storage configuration instead of dropping files.
The separate GitHub/Vercel checkout has not been changed.

## Deployment and verification

1. Confirm the three platform variables exist with the intended environment scope;
   do not paste their values into logs. Confirm the static ConfigMap uses s3.
2. Commit/review the source and package-lock changes, then push using your normal
   GitLab MR workflow. No automatic push/deploy is performed by the coding agent.
3. Run build and staging deploy. No database migration is needed for storage URLs.
4. Login and upload a small PNG to community chat. The response mediaUrl should
   start with /api/files/community-chat-files/. The object should appear under
   that prefix in the configured staging bucket.
5. Open the image in the same logged-in browser. Inspect GET /api/files/...: 200.
6. Try the same URL while logged out or using an unrelated channel account: 401
   or 404, with no file content.
7. Test a channel cover, report evidence, consultation document and consultation
   chat attachment. Test owner/participant access and denial for unrelated users.
8. Confirm unsupported types or files above 10 MiB fail rather than create an
   attachmentless message. A storage outage must return a storage error.
9. Verify staging and production use different platform-provisioned buckets.

Local upload to the campus MinIO endpoint needs Admin VPN; without it use the
mocked automated tests, then perform the real storage check on deployed staging.
No direct pod access is needed for the browser/API verification above.

## Troubleshooting

- Upload 500: inspect safe [storage-failed] category and confirm job variables.
- AccessDenied: validate the platform credential/bucket pairing; do not broaden IAM.
- NoSuchBucket: confirm AWS_BUCKET comes from the correct environment.
- Timeout: check deployment connectivity and AWS_ENDPOINT.
- Download 401: login and open through the application, not a server-side image
  optimizer that omits the user's cookies.
- Download 404: check membership/ownership and whether the DB record still points
  to this exact application URL. Do not use bucket listing as an authorization rule.
