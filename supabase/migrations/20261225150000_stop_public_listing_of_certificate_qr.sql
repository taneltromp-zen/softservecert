-- QR file names contain the verification code. This policy let anyone list the
-- bucket and collect every code. The bucket is public, so opening an image by
-- its address does not need a select policy.
drop policy if exists "Anyone can read a certificate QR code" on storage.objects;
